import type { GenerationMeta, StorageDriver } from './contracts';

export const PENDING_RESTORE_JOURNAL_KEY = 'pending_restore';
export const RESTORE_RECOVERY_LOCK_NAME = 'scholaros_restore_recovery_exclusive_lock';
export const RESTORE_LEASE_LS_KEY = 'scholaros_restore_lease_v1';
export const RESTORE_LEASE_TTL_MS = 6000;

export type JournalStoreSnapshot =
  | { captured: false }
  | { captured: true; present: boolean; value: unknown };

export interface PendingRestoreJournal {
  status: 'in_progress';
  startedAt: string;
  expectedGeneration: string;
  expectedRevision: number;
  restoreScope?: 'full_profile' | 'legacy_scholar_data';
  ownerTabId?: string;
  heartbeatAt?: number;
  localStorageSnapshot: Array<[string, string | null]>;
  storeSnapshots?: {
    legacyIdb: JournalStoreSnapshot;
    chatThreads: JournalStoreSnapshot;
    overlay: JournalStoreSnapshot;
  };
  legacyIdbSnapshot?: unknown;
  chatThreadsSnapshot?: unknown;
  overlaySnapshot?: unknown;
}

let currentTabId: string | null = null;

/**
 * Returns a stable identifier for the current browser tab/runtime context.
 */
export function getCurrentTabId(): string {
  if (currentTabId) return currentTabId;
  const rand =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  currentTabId = `tab_${rand}`;
  return currentTabId;
}

export function hasActiveExternalRestoreLease(currentTabId: string): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    const raw = window.localStorage.getItem(RESTORE_LEASE_LS_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { ownerTabId?: string; expiresAt?: number };
    return (
      typeof parsed.ownerTabId === 'string' &&
      parsed.ownerTabId !== currentTabId &&
      typeof parsed.expiresAt === 'number' &&
      Date.now() < parsed.expiresAt
    );
  } catch {
    return false;
  }
}

/**
 * Keeps both the localStorage lease marker and the durable journal heartbeat fresh while a
 * restore is staged, preventing another tab from timing out a legitimate slow restore when
 * navigator.locks is unavailable.
 */
export function startRestoreLeaseHeartbeat(
  driver: StorageDriver,
  journal: PendingRestoreJournal,
  ownerTabId: string
): () => void {
  let stopped = false;

  const writeLeaseMarker = () => {
    if (stopped || typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(
        RESTORE_LEASE_LS_KEY,
        JSON.stringify({
          ownerTabId,
          updatedAt: Date.now(),
          expiresAt: Date.now() + RESTORE_LEASE_TTL_MS,
        })
      );
    } catch {
      // Ignore LS quota restrictions on lease hint
    }
  };

  writeLeaseMarker();
  const timer = setInterval(() => {
    if (stopped) return;
    writeLeaseMarker();
    const updated: PendingRestoreJournal = {
      ...journal,
      heartbeatAt: Date.now(),
    };
    void driver.put('journal', PENDING_RESTORE_JOURNAL_KEY, updated).catch(() => undefined);
  }, 800);

  return () => {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(RESTORE_LEASE_LS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { ownerTabId?: string };
          if (parsed.ownerTabId === ownerTabId) {
            window.localStorage.removeItem(RESTORE_LEASE_LS_KEY);
          }
        }
      } catch {
        // Ignore LS lease cleanup failure
      }
    }
  };
}

/**
 * Acquires the non-blocking shared restore lock for ordinary persistence writes so background
 * autosaves cannot overwrite localStorage or IndexedDB while another tab is staging a restore.
 */
export async function withOrdinaryPersistLock<T>(fn: () => Promise<T>): Promise<T | null> {
  if (hasActiveExternalRestoreLease(getCurrentTabId())) {
    return null;
  }

  const lockManager =
    typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function'
      ? navigator.locks
      : null;

  if (!lockManager) {
    return fn();
  }

  return lockManager.request(
    RESTORE_RECOVERY_LOCK_NAME,
    { mode: 'shared', ifAvailable: true },
    async (lock) => {
      if (!lock) return null;
      return fn();
    }
  );
}

/**
 * Serializes restore execution across concurrent browser tabs using Web Locks.
 */
export async function withRestoreExclusiveLock<T>(fn: () => Promise<T>): Promise<T> {
  const lockManager =
    typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function'
      ? navigator.locks
      : null;

  if (!lockManager) {
    if (hasActiveExternalRestoreLease(getCurrentTabId())) {
      throw new Error(
        'Một tab ScholarOS khác đang thực hiện khôi phục hoặc phục hồi dữ liệu. Vui lòng đợi tab kia hoàn tất rồi thử lại.'
      );
    }
    return fn();
  }

  return lockManager.request(
    RESTORE_RECOVERY_LOCK_NAME,
    { mode: 'exclusive', ifAvailable: true },
    async (lock) => {
      if (!lock) {
        throw new Error(
          'Một tab ScholarOS khác đang thực hiện khôi phục hoặc phục hồi dữ liệu. Vui lòng đợi tab kia hoàn tất rồi thử lại.'
        );
      }
      return fn();
    }
  );
}

/**
 * Acquires the exclusive restore/recovery lock during boot recovery without letting a second tab
 * roll back an in-flight restore occurring in another tab.
 */
export async function withBootRecoveryExclusiveLock<T>(
  fn: (hasWebLock: boolean) => Promise<T>,
  timeoutMs = 2500
): Promise<T> {
  const lockManager =
    typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function'
      ? navigator.locks
      : null;

  if (!lockManager) {
    return fn(false);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await lockManager.request(
      RESTORE_RECOVERY_LOCK_NAME,
      { mode: 'exclusive', signal: controller.signal },
      async () => {
        clearTimeout(timer);
        return fn(true);
      }
    );
  } catch (err) {
    clearTimeout(timer);
    if (
      controller.signal.aborted ||
      (err instanceof Error && (err.name === 'AbortError' || /abort/i.test(err.message)))
    ) {
      throw new Error(
        'ACTIVE_RESTORE_IN_ANOTHER_TAB: Một tab ScholarOS khác đang thực hiện khôi phục dữ liệu. Đã tạm khóa mở trang để bảo vệ dữ liệu — hãy bấm Thử tải lại sau khi tab kia hoàn tất.'
      );
    }
    throw err;
  }
}

export function captureLocalStorageSnapshotStrict(
  keys: readonly string[]
): Map<string, string | null> {
  const snapshot = new Map<string, string | null>();
  if (typeof window === 'undefined' || !window.localStorage) {
    return snapshot;
  }
  for (const key of keys) {
    // Allow read errors to propagate instead of coercing unreadable keys to null
    const val = window.localStorage.getItem(key);
    snapshot.set(key, val);
  }
  return snapshot;
}

export function rollbackLocalStorageSnapshotStrict(
  snapshot: Iterable<[string, string | null]>
): string[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  const failedKeys: string[] = [];
  for (const [key, prevVal] of snapshot) {
    try {
      if (prevVal === null) {
        window.localStorage.removeItem(key);
        if (window.localStorage.getItem(key) !== null) {
          failedKeys.push(key);
        }
      } else {
        window.localStorage.setItem(key, prevVal);
        if (window.localStorage.getItem(key) !== prevVal) {
          failedKeys.push(key);
        }
      }
    } catch {
      failedKeys.push(key);
    }
  }
  return failedKeys;
}

async function replayIdbRecord(
  dbName: string,
  version: number,
  storeName: string,
  key: string,
  present: boolean,
  value: unknown
): Promise<boolean> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return true;
  }
  return new Promise((resolve) => {
    try {
      const openReq = window.indexedDB.open(dbName, version);
      openReq.onupgradeneeded = () => {
        const db = openReq.result;
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName);
        }
      };
      openReq.onerror = () => resolve(false);
      openReq.onsuccess = () => {
        const db = openReq.result;
        try {
          if (!db.objectStoreNames.contains(storeName)) {
            resolve(!present);
            return;
          }
          const tx = db.transaction(storeName, 'readwrite');
          const store = tx.objectStore(storeName);
          if (!present) {
            store.delete(key);
          } else {
            store.put(value, key);
          }
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
          tx.onabort = () => resolve(false);
        } catch {
          resolve(false);
        }
      };
    } catch {
      resolve(false);
    }
  });
}

function resolveStoreSnapshot(
  explicit: JournalStoreSnapshot | undefined,
  legacyField: unknown
): JournalStoreSnapshot {
  if (explicit) {
    return explicit;
  }
  if (legacyField === undefined) {
    return { captured: false };
  }
  return {
    captured: true,
    present: legacyField !== null,
    value: legacyField,
  };
}

export async function replayPendingRestoreJournal(
  journal: PendingRestoreJournal
): Promise<{ ok: boolean; failures: string[] }> {
  const failures: string[] = [];
  const lsFailed = rollbackLocalStorageSnapshotStrict(journal.localStorageSnapshot || []);
  for (const k of lsFailed) {
    failures.push(`localStorage:${k}`);
  }

  const legacySnap = resolveStoreSnapshot(journal.storeSnapshots?.legacyIdb, journal.legacyIdbSnapshot);
  const chatSnap = resolveStoreSnapshot(journal.storeSnapshots?.chatThreads, journal.chatThreadsSnapshot);
  const overlaySnap = resolveStoreSnapshot(journal.storeSnapshots?.overlay, journal.overlaySnapshot);

  const [legacyOk, chatOk, overlayOk] = await Promise.all([
    legacySnap.captured
      ? replayIdbRecord('ScholarOSDB', 1, 'snapshots', 'primary', legacySnap.present, legacySnap.value)
      : Promise.resolve(true),
    chatSnap.captured
      ? replayIdbRecord(
          'scholaros_chat_history_db',
          1,
          'chat_threads',
          'threads',
          chatSnap.present,
          chatSnap.value
        )
      : Promise.resolve(true),
    overlaySnap.captured
      ? replayIdbRecord(
          'scholaros_chat_history_db',
          1,
          'overlay_threads',
          'all',
          overlaySnap.present,
          overlaySnap.value
        )
      : Promise.resolve(true),
  ]);

  if (!legacyOk) failures.push('ScholarOSDB');
  if (!chatOk) failures.push('ChatThreadsIDB');
  if (!overlayOk) failures.push('TutorOverlayIDB');

  return { ok: failures.length === 0, failures };
}

/**
 * Deletes the pending restore WAL entry and verifies read-back absence.
 */
export async function deletePendingRestoreJournalStrict(
  driver: StorageDriver
): Promise<string | null> {
  try {
    await driver.delete('journal', PENDING_RESTORE_JOURNAL_KEY);
    const verify = await driver.get<PendingRestoreJournal>('journal', PENDING_RESTORE_JOURNAL_KEY);
    if (verify !== null) {
      return 'Không thể xóa nhật ký phục hồi (pending_restore) sau khi hoàn tất.';
    }
    return null;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'lỗi xóa nhật ký';
    return `Không thể xóa nhật ký phục hồi (pending_restore): ${msg}.`;
  }
}

export async function recoverPendingRestoreIfNeeded(
  driver: StorageDriver,
  meta: GenerationMeta,
  options?: { hasWebLock?: boolean }
): Promise<{ recovered: boolean; error?: string }> {
  let pending: PendingRestoreJournal | null;
  try {
    pending = await driver.get<PendingRestoreJournal>(
      'journal',
      PENDING_RESTORE_JOURNAL_KEY
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'lỗi đọc IndexedDB';
    return {
      recovered: false,
      error: `Không thể đọc nhật ký phục hồi (pending_restore): ${msg}.`,
    };
  }

  if (!pending || pending.status !== 'in_progress') {
    return { recovered: false };
  }

  const tabId = getCurrentTabId();
  if (
    !options?.hasWebLock &&
    (hasActiveExternalRestoreLease(tabId) ||
      (pending.ownerTabId &&
        pending.ownerTabId !== tabId &&
        typeof pending.heartbeatAt === 'number' &&
        Date.now() - pending.heartbeatAt < RESTORE_LEASE_TTL_MS))
  ) {
    return {
      recovered: false,
      error:
        'ACTIVE_RESTORE_IN_ANOTHER_TAB: Một tab ScholarOS khác đang thực hiện khôi phục dữ liệu. Đã tạm khóa mở trang để bảo vệ dữ liệu.',
    };
  }

  // If atomic generation switch already advanced past the expected pre-restore generation,
  // commit succeeded and only journal cleanup remained.
  if (
    meta.activeGeneration !== pending.expectedGeneration ||
    meta.revision !== pending.expectedRevision
  ) {
    const deleteError = await deletePendingRestoreJournalStrict(driver);
    if (deleteError) {
      return { recovered: false, error: deleteError };
    }
    return { recovered: false };
  }

  const replay = await replayPendingRestoreJournal(pending);
  if (!replay.ok) {
    return {
      recovered: false,
      error: `Phát hiện phiên khôi phục chưa hoàn tất và hoàn tác thất bại ở [${replay.failures.join(', ')}].`,
    };
  }

  const cleanupError = await deletePendingRestoreJournalStrict(driver);
  if (cleanupError) {
    return {
      recovered: false,
      error: `Đã hoàn tác dữ liệu về trạng thái cũ nhưng ${cleanupError}`,
    };
  }

  return { recovered: true };
}
