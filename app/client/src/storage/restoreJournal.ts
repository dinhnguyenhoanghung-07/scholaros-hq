import type { GenerationMeta, StorageDriver } from './contracts';

export const PENDING_RESTORE_JOURNAL_KEY = 'pending_restore';

export interface PendingRestoreJournal {
  status: 'in_progress';
  startedAt: string;
  expectedGeneration: string;
  expectedRevision: number;
  localStorageSnapshot: Array<[string, string | null]>;
  legacyIdbSnapshot: unknown;
  chatThreadsSnapshot: unknown;
  overlaySnapshot: unknown;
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
            resolve(value === null || value === undefined);
            return;
          }
          const tx = db.transaction(storeName, 'readwrite');
          const store = tx.objectStore(storeName);
          if (value === null || value === undefined) {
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

export async function replayPendingRestoreJournal(
  journal: PendingRestoreJournal
): Promise<{ ok: boolean; failures: string[] }> {
  const failures: string[] = [];
  const lsFailed = rollbackLocalStorageSnapshotStrict(journal.localStorageSnapshot || []);
  for (const k of lsFailed) {
    failures.push(`localStorage:${k}`);
  }

  const [legacyOk, chatOk, overlayOk] = await Promise.all([
    replayIdbRecord('ScholarOSDB', 1, 'snapshots', 'primary', journal.legacyIdbSnapshot),
    replayIdbRecord(
      'scholaros_chat_history_db',
      1,
      'chat_threads',
      'threads',
      journal.chatThreadsSnapshot
    ),
    replayIdbRecord(
      'scholaros_chat_history_db',
      1,
      'overlay_threads',
      'all',
      journal.overlaySnapshot
    ),
  ]);

  if (!legacyOk) failures.push('ScholarOSDB');
  if (!chatOk) failures.push('ChatThreadsIDB');
  if (!overlayOk) failures.push('TutorOverlayIDB');

  return { ok: failures.length === 0, failures };
}

export async function recoverPendingRestoreIfNeeded(
  driver: StorageDriver,
  meta: GenerationMeta
): Promise<{ recovered: boolean; error?: string }> {
  const pending = await driver.get<PendingRestoreJournal>(
    'journal',
    PENDING_RESTORE_JOURNAL_KEY
  );
  if (!pending || pending.status !== 'in_progress') {
    return { recovered: false };
  }

  // If atomic generation switch already advanced past the expected pre-restore generation,
  // commit succeeded and only journal cleanup remained.
  if (
    meta.activeGeneration !== pending.expectedGeneration ||
    meta.revision !== pending.expectedRevision
  ) {
    await driver.delete('journal', PENDING_RESTORE_JOURNAL_KEY).catch(() => undefined);
    return { recovered: false };
  }

  const replay = await replayPendingRestoreJournal(pending);
  if (replay.ok) {
    await driver.delete('journal', PENDING_RESTORE_JOURNAL_KEY).catch(() => undefined);
    return { recovered: true };
  }

  return {
    recovered: false,
    error: `Phát hiện phiên khôi phục chưa hoàn tất và hoàn tác thất bại ở [${replay.failures.join(', ')}].`,
  };
}
