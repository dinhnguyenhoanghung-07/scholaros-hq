import { registerBootResetHookForTests } from './bootstrap';
import { getCurrentTabId } from './restoreJournal';

export const MEDIA_SYNC_STATE_LS_KEY = 'scholaros_media_sync_state_v1';
export const MEDIA_ACTIVE_WRITER_LOCK_NAME = 'scholaros_media_active_writer_shared_lock';
export const MEDIA_SYNC_CHANNEL_NAME = 'scholaros_media_sync_channel_v1';

export const MEDIA_SYNC_IDB_NAME = 'scholaros_media_sync_db';
export const MEDIA_SYNC_IDB_VERSION = 2;
export const MEDIA_SYNC_IDB_STORE = 'pending_markers';
export const MEDIA_SYNC_COMPLETED_IDB_STORE = 'completed_markers';

export const MEDIA_SYNC_CACHE_NAME = 'scholaros-media-sync-wal-v1';
export const MEDIA_SYNC_STATUS_EVENT = 'scholaros:media-sync-status';

const CACHE_PENDING_PREFIX = '/__scholaros_media_sync__/pending/';
const CACHE_COMPLETED_PREFIX = '/__scholaros_media_sync__/completed/';
const CACHE_ROOT_PREFIX = '/__scholaros_media_sync__/';

const MEDIA_SYNC_PROBE_LS_KEY = 'scholaros_media_sync_probe_v1';
const WRITER_LOCK_PREFIX = 'scholaros_media_writer_alive_';
const WRITER_HEARTBEAT_INTERVAL_MS = 800;
const WRITER_LOCK_ACQUIRE_GRACE_MS = 350;
const NO_LOCKS_HEARTBEAT_TTL_MS = 4000;
const CLEANUP_FAST_ATTEMPTS = 12;
const CLEANUP_FAST_RETRY_MS = 50;
const CLEANUP_SLOW_RETRY_MS = 500;
const MEDIA_SYNC_IDB_BLOCKED_GRACE_MS = 300;
const MEDIA_SYNC_IDB_OPEN_TIMEOUT_MS = 1800;

export type MediaSyncScope = 'chat' | 'overlay';

export interface SharedMediaPendingEntry {
  tabId: string;
  scope: MediaSyncScope;
  generationKey: string;
  seq: number;
  hasMedia: boolean;
  startedAt: number;
  heartbeatAt: number;
}

export interface SharedMediaCompletedEntry {
  tabId: string;
  scope: MediaSyncScope;
  generationKey: string;
  maxCommittedSeq: number;
  updatedAt: number;
}

export interface SharedMediaSyncState {
  generationKey: string;
  committedRevision: number;
  pending: Record<string, SharedMediaPendingEntry>;
}

export interface SharedMediaAnnounceResult {
  lsPublished: boolean;
  hasWebLocks: boolean;
  hasBroadcastChannel: boolean;
  coordinated: boolean;
}

export type SharedMediaInspectionStatus =
  | 'clean'
  | 'live_pending'
  | 'crashed_pending'
  | 'coordination_unavailable'
  | 'upgrade_blocked';

export interface MediaSyncPersistenceStatus {
  pendingCount: number;
  unconfirmedCount: number;
  cleaningCount: number;
  state: 'clean' | 'pending' | 'unconfirmed';
}

type MediaSyncChannelMessage =
  | { type: 'media-pending'; entry: SharedMediaPendingEntry; lsPublished: boolean }
  | { type: 'media-committed'; tabId: string; scope: MediaSyncScope; generationKey: string; seq: number }
  | { type: 'media-cleared'; tabId: string; scopes: MediaSyncScope[] }
  | { type: 'media-generation-reset'; tabId: string; generationKey: string }
  | { type: 'media-sync-query'; fromTabId: string };

const activeLocalPendingScopes = new Set<MediaSyncScope>();
const localPendingEntries = new Map<MediaSyncScope, SharedMediaPendingEntry>();
const localUnpublishedScopes = new Set<MediaSyncScope>();
const unconfirmedDurableScopes = new Set<MediaSyncScope>();
const observedRemotePending = new Map<string, SharedMediaPendingEntry>();
const observedRemoteCommitted = new Map<string, { generationKey: string; maxCommittedSeq: number }>();
const statusListeners = new Set<(status: MediaSyncPersistenceStatus) => void>();
const activeCleanupTimers = new Set<ReturnType<typeof setTimeout>>();
const upgradeUnblockedWaiters = new Set<() => void>();

function notifyUpgradeUnblockedWaiters(): void {
  if (upgradeUnblockedWaiters.size === 0) return;
  const waiters = Array.from(upgradeUnblockedWaiters);
  upgradeUnblockedWaiters.clear();
  for (const wake of waiters) {
    try {
      wake();
    } catch {
      // isolate waiter errors
    }
  }
}

let observedRemoteRevision = 0;
let uncoordinatedPendingGenerationKey: string | null = null;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let beforeUnloadBoundWindow: Window | null = null;

let sharedLockHoldSeq = 0;
let sharedLockHeld = false;
let sharedLockAcquiring = false;
let sharedLockFailed = false;
let releaseSharedLock: (() => void) | null = null;
let sharedLockPromise: Promise<void> | null = null;
let sharedLockWaiters: Array<() => void> = [];

let livenessLockHoldSeq = 0;
let livenessLockHeld = false;
let livenessLockAcquiring = false;
let releaseLivenessLock: (() => void) | null = null;
let livenessLockPromise: Promise<void> | null = null;

let syncChannel: BroadcastChannel | null = null;

let mediaSyncIdbHandle: IDBDatabase | null = null;
let mediaSyncIdbPromise: Promise<IDBDatabase | null> | null = null;
let mediaSyncIdbFactoryRef: IDBFactory | null = null;
let mediaSyncIdbSupported: boolean | null = null;
let mediaSyncIdbOpenFailed = false;
let mediaSyncIdbUpgradeBlocked = false;
let idbMarkerOpChain: Promise<void> = Promise.resolve();

let mediaSyncCacheHandle: Cache | null = null;
let mediaSyncCachePromise: Promise<Cache | null> | null = null;
let mediaSyncCacheFactoryRef: CacheStorage | null = null;
let cacheMarkerOpChain: Promise<void> = Promise.resolve();

let pendingCleanupCount = 0;
let mediaSyncEpoch = 1;

function emptyState(): SharedMediaSyncState {
  return { generationKey: '', committedRevision: 0, pending: {} };
}

function flushSharedLockWaiters(): void {
  if (sharedLockWaiters.length === 0) return;
  const waiters = sharedLockWaiters;
  sharedLockWaiters = [];
  for (const resolve of waiters) resolve();
}

function isValidPendingEntry(v: unknown): v is SharedMediaPendingEntry {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const e = v as Partial<SharedMediaPendingEntry>;
  return (
    typeof e.tabId === 'string' &&
    e.tabId.length > 0 &&
    (e.scope === 'chat' || e.scope === 'overlay') &&
    typeof e.generationKey === 'string' &&
    e.generationKey.length > 0 &&
    typeof e.seq === 'number' &&
    Number.isFinite(e.seq) &&
    typeof e.hasMedia === 'boolean' &&
    typeof e.startedAt === 'number' &&
    Number.isFinite(e.startedAt) &&
    typeof e.heartbeatAt === 'number' &&
    Number.isFinite(e.heartbeatAt)
  );
}

function isValidCompletedEntry(v: unknown): v is SharedMediaCompletedEntry {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const e = v as Partial<SharedMediaCompletedEntry>;
  return (
    typeof e.tabId === 'string' &&
    e.tabId.length > 0 &&
    (e.scope === 'chat' || e.scope === 'overlay') &&
    typeof e.generationKey === 'string' &&
    e.generationKey.length > 0 &&
    typeof e.maxCommittedSeq === 'number' &&
    Number.isFinite(e.maxCommittedSeq) &&
    typeof e.updatedAt === 'number' &&
    Number.isFinite(e.updatedAt)
  );
}

function handleBeforeUnload(ev: BeforeUnloadEvent): void {
  if (activeLocalPendingScopes.size === 0 && unconfirmedDurableScopes.size === 0) return;
  ev.preventDefault();
  ev.returnValue = '';
}

function syncBeforeUnloadGuard(): void {
  if (typeof window === 'undefined') return;
  const shouldGuard = activeLocalPendingScopes.size > 0 || unconfirmedDurableScopes.size > 0;
  if (shouldGuard && beforeUnloadBoundWindow !== window) {
    try {
      if (typeof window.addEventListener === 'function') {
        window.addEventListener('beforeunload', handleBeforeUnload);
        beforeUnloadBoundWindow = window;
      }
    } catch {
      // ignore listener restrictions
    }
  } else if (!shouldGuard && beforeUnloadBoundWindow) {
    detachBeforeUnloadGuard();
  }
}

function detachBeforeUnloadGuard(): void {
  if (!beforeUnloadBoundWindow) return;
  try {
    if (typeof beforeUnloadBoundWindow.removeEventListener === 'function') {
      beforeUnloadBoundWindow.removeEventListener('beforeunload', handleBeforeUnload);
    }
  } catch {
    // ignore cleanup errors
  }
  beforeUnloadBoundWindow = null;
}

export function getMediaSyncPersistenceStatus(): MediaSyncPersistenceStatus {
  const unconfirmedCount = unconfirmedDurableScopes.size;
  const pendingCount = activeLocalPendingScopes.size;
  return {
    pendingCount,
    unconfirmedCount,
    cleaningCount: pendingCleanupCount,
    state: unconfirmedCount > 0 ? 'unconfirmed' : pendingCount > 0 ? 'pending' : 'clean',
  };
}

function emitPersistenceStatus(): void {
  syncBeforeUnloadGuard();
  const status = getMediaSyncPersistenceStatus();
  for (const listener of statusListeners) {
    try {
      listener(status);
    } catch {
      // isolate subscriber errors
    }
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent(MEDIA_SYNC_STATUS_EVENT, { detail: status }));
    } catch {
      // ignore dispatch restrictions
    }
  }
}

export function subscribeMediaSyncPersistenceStatus(
  cb: (status: MediaSyncPersistenceStatus) => void
): () => void {
  statusListeners.add(cb);
  return () => {
    statusListeners.delete(cb);
  };
}

function hasBrowserIndexedDB(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window && Boolean(window.indexedDB);
}

function canUseMediaSyncIDB(): boolean {
  if (!hasBrowserIndexedDB()) return false;
  if (mediaSyncIdbSupported === false && mediaSyncIdbFactoryRef === window.indexedDB) {
    return false;
  }
  return true;
}

function hasWindowCacheStorage(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.caches) &&
    typeof window.caches.open === 'function'
  );
}

function openMediaSyncIDB(): Promise<IDBDatabase | null> {
  if (!hasBrowserIndexedDB()) return Promise.resolve(null);
  const currentFactory = window.indexedDB;
  if (mediaSyncIdbPromise && mediaSyncIdbFactoryRef === currentFactory) {
    return mediaSyncIdbPromise;
  }
  mediaSyncIdbSupported = null;
  mediaSyncIdbOpenFailed = false;
  mediaSyncIdbUpgradeBlocked = false;
  mediaSyncIdbFactoryRef = currentFactory;
  const opEpoch = mediaSyncEpoch;

  let thisPromise: Promise<IDBDatabase | null> | null = null;
  thisPromise = new Promise<IDBDatabase | null>((resolve) => {
    let settled = false;
    let blockedGraceTimer: ReturnType<typeof setTimeout> | null = null;
    let openTimer: ReturnType<typeof setTimeout> | null = null;

    const clearTimers = () => {
      if (blockedGraceTimer !== null) {
        clearTimeout(blockedGraceTimer);
        blockedGraceTimer = null;
      }
      if (openTimer !== null) {
        clearTimeout(openTimer);
        openTimer = null;
      }
    };

    const settleBlocked = () => {
      if (opEpoch !== mediaSyncEpoch) {
        if (!settled) {
          settled = true;
          clearTimers();
          resolve(null);
        }
        return;
      }
      mediaSyncIdbUpgradeBlocked = true;
      mediaSyncIdbOpenFailed = true;
      if (mediaSyncIdbPromise === thisPromise) {
        mediaSyncIdbPromise = null;
      }
      if (!settled) {
        settled = true;
        clearTimers();
        resolve(null);
      }
    };

    openTimer = setTimeout(() => {
      openTimer = null;
      settleBlocked();
    }, MEDIA_SYNC_IDB_OPEN_TIMEOUT_MS);
    if (typeof (openTimer as unknown as { unref?: () => void }).unref === 'function') {
      (openTimer as unknown as { unref: () => void }).unref();
    }

    try {
      const req = currentFactory.open(MEDIA_SYNC_IDB_NAME, MEDIA_SYNC_IDB_VERSION);
      req.onblocked = () => {
        if (opEpoch !== mediaSyncEpoch) return;
        mediaSyncIdbUpgradeBlocked = true;
        if (settled || blockedGraceTimer !== null) return;
        blockedGraceTimer = setTimeout(() => {
          blockedGraceTimer = null;
          settleBlocked();
        }, MEDIA_SYNC_IDB_BLOCKED_GRACE_MS);
        if (typeof (blockedGraceTimer as unknown as { unref?: () => void }).unref === 'function') {
          (blockedGraceTimer as unknown as { unref: () => void }).unref();
        }
      };
      req.onupgradeneeded = () => {
        if (blockedGraceTimer !== null) {
          clearTimeout(blockedGraceTimer);
          blockedGraceTimer = null;
        }
        if (opEpoch !== mediaSyncEpoch) return;
        mediaSyncIdbUpgradeBlocked = false;
        notifyUpgradeUnblockedWaiters();
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(MEDIA_SYNC_IDB_STORE)) {
            db.createObjectStore(MEDIA_SYNC_IDB_STORE);
          }
          if (!db.objectStoreNames.contains(MEDIA_SYNC_COMPLETED_IDB_STORE)) {
            db.createObjectStore(MEDIA_SYNC_COMPLETED_IDB_STORE);
          }
        } catch {
          // Handled by store presence check in onsuccess
        }
      };
      req.onsuccess = () => {
        clearTimers();
        const db = req.result;
        if (opEpoch !== mediaSyncEpoch) {
          try {
            db?.close?.();
          } catch {
            // ignore close errors
          }
          if (!settled) {
            settled = true;
            resolve(null);
          }
          return;
        }
        if (settled) {
          // Late unblock after earlier blocked/timeout settlement: release handle cleanly so next open acquires v2
          try {
            db?.close?.();
          } catch {
            // ignore close errors
          }
          mediaSyncIdbUpgradeBlocked = false;
          mediaSyncIdbOpenFailed = false;
          if (mediaSyncIdbPromise === thisPromise) {
            mediaSyncIdbPromise = null;
          }
          notifyUpgradeUnblockedWaiters();
          return;
        }
        if (
          !db ||
          !db.objectStoreNames ||
          !db.objectStoreNames.contains(MEDIA_SYNC_IDB_STORE) ||
          !db.objectStoreNames.contains(MEDIA_SYNC_COMPLETED_IDB_STORE)
        ) {
          mediaSyncIdbSupported = false;
          mediaSyncIdbUpgradeBlocked = false;
          settled = true;
          resolve(null);
          return;
        }
        try {
          const probeTx = db.transaction(MEDIA_SYNC_IDB_STORE, 'readonly');
          const probeStore = probeTx.objectStore(MEDIA_SYNC_IDB_STORE);
          if (!probeStore || typeof probeStore.getAll !== 'function') {
            mediaSyncIdbSupported = false;
            mediaSyncIdbUpgradeBlocked = false;
            settled = true;
            resolve(null);
            return;
          }
        } catch {
          mediaSyncIdbSupported = false;
          mediaSyncIdbUpgradeBlocked = false;
          settled = true;
          resolve(null);
          return;
        }
        db.onversionchange = () => {
          try {
            db.close();
          } catch {
            // ignore close errors
          }
          if (mediaSyncIdbHandle === db) {
            mediaSyncIdbHandle = null;
          }
          if (mediaSyncIdbPromise === thisPromise) {
            mediaSyncIdbPromise = null;
          }
        };
        mediaSyncIdbSupported = true;
        mediaSyncIdbHandle = db;
        mediaSyncIdbOpenFailed = false;
        mediaSyncIdbUpgradeBlocked = false;
        notifyUpgradeUnblockedWaiters();
        settled = true;
        resolve(db);
      };
      req.onerror = () => {
        clearTimers();
        if (opEpoch === mediaSyncEpoch) {
          mediaSyncIdbOpenFailed = true;
          if (mediaSyncIdbPromise === thisPromise) {
            mediaSyncIdbPromise = null;
          }
        }
        if (!settled) {
          settled = true;
          resolve(null);
        }
      };
    } catch {
      clearTimers();
      if (opEpoch === mediaSyncEpoch) {
        mediaSyncIdbOpenFailed = true;
        if (mediaSyncIdbPromise === thisPromise) {
          mediaSyncIdbPromise = null;
        }
      }
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }
  });
  mediaSyncIdbPromise = thisPromise;
  return thisPromise;
}

function openMediaSyncCache(): Promise<Cache | null> {
  if (!hasWindowCacheStorage()) return Promise.resolve(null);
  const currentFactory = window.caches;
  if (mediaSyncCachePromise && mediaSyncCacheFactoryRef === currentFactory) {
    return mediaSyncCachePromise;
  }
  mediaSyncCacheFactoryRef = currentFactory;
  const opEpoch = mediaSyncEpoch;
  mediaSyncCachePromise = currentFactory
    .open(MEDIA_SYNC_CACHE_NAME)
    .then((cache) => {
      if (opEpoch !== mediaSyncEpoch) return null;
      mediaSyncCacheHandle = cache;
      return cache;
    })
    .catch(() => null);
  return mediaSyncCachePromise;
}

function enqueueIdbMarkerOp(op: () => Promise<void>): Promise<void> {
  const opEpoch = mediaSyncEpoch;
  const wrapped = async () => {
    if (opEpoch !== mediaSyncEpoch) return;
    await op();
  };
  const next = idbMarkerOpChain.then(wrapped, wrapped);
  idbMarkerOpChain = next.catch(() => undefined);
  return next;
}

function enqueueCacheMarkerOp(op: () => Promise<void>): Promise<void> {
  const opEpoch = mediaSyncEpoch;
  const wrapped = async () => {
    if (opEpoch !== mediaSyncEpoch) return;
    await op();
  };
  const next = cacheMarkerOpChain.then(wrapped, wrapped);
  cacheMarkerOpChain = next.catch(() => undefined);
  return next;
}

async function waitForLocalDurableMarkerOps(timeoutMs?: number): Promise<void> {
  const all = Promise.allSettled([
    idbMarkerOpChain.catch(() => undefined),
    cacheMarkerOpChain.catch(() => undefined),
  ]);
  if (typeof timeoutMs !== 'number' || timeoutMs <= 0) {
    await all;
    return;
  }
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, timeoutMs);
    if (typeof (timer as unknown as { unref?: () => void }).unref === 'function') {
      (timer as unknown as { unref: () => void }).unref();
    }
    void all.finally(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}

function runVerifiedCleanupWithRetry(
  op: () => Promise<boolean>,
  enqueue: (fn: () => Promise<void>) => Promise<void>,
  opEpoch: number,
  onVerified: () => void
): void {
  let attempt = 0;

  const tryOnce = () => {
    if (opEpoch !== mediaSyncEpoch) {
      onVerified();
      return;
    }
    attempt += 1;
    let succeeded = false;
    void enqueue(async () => {
      if (opEpoch !== mediaSyncEpoch) {
        succeeded = true;
        return;
      }
      succeeded = await op();
    }).finally(() => {
      if (opEpoch !== mediaSyncEpoch || succeeded) {
        onVerified();
        return;
      }
      const delayMs =
        mediaSyncIdbUpgradeBlocked || attempt > CLEANUP_FAST_ATTEMPTS
          ? CLEANUP_SLOW_RETRY_MS
          : CLEANUP_FAST_RETRY_MS;
      let fired = false;
      const wake = () => {
        if (fired) return;
        fired = true;
        clearTimeout(timer);
        activeCleanupTimers.delete(timer);
        upgradeUnblockedWaiters.delete(wake);
        tryOnce();
      };
      const timer = setTimeout(wake, delayMs);
      if (typeof (timer as unknown as { unref?: () => void }).unref === 'function') {
        (timer as unknown as { unref: () => void }).unref();
      }
      activeCleanupTimers.add(timer);
      if (mediaSyncIdbUpgradeBlocked) {
        upgradeUnblockedWaiters.add(wake);
      }
    });
  };

  tryOnce();
}

async function putPendingEntryToIDB(
  key: string,
  entry: SharedMediaPendingEntry
): Promise<{ ok: boolean; skippedAlreadyCommitted: boolean }> {
  const db = await openMediaSyncIDB();
  if (!db) return { ok: false, skippedAlreadyCommitted: false };
  return new Promise((resolve) => {
    let skipped = false;
    try {
      const tx = db.transaction([MEDIA_SYNC_IDB_STORE, MEDIA_SYNC_COMPLETED_IDB_STORE], 'readwrite');
      const pendingStore = tx.objectStore(MEDIA_SYNC_IDB_STORE);
      const completedStore = tx.objectStore(MEDIA_SYNC_COMPLETED_IDB_STORE);

      const completedReq = completedStore.get(key);
      completedReq.onsuccess = () => {
        const completed = completedReq.result;
        if (
          isValidCompletedEntry(completed) &&
          completed.generationKey === entry.generationKey &&
          completed.maxCommittedSeq >= entry.seq
        ) {
          skipped = true;
          const staleReq = pendingStore.get(key);
          staleReq.onsuccess = () => {
            const stale = staleReq.result;
            if (
              isValidPendingEntry(stale) &&
              stale.generationKey === completed.generationKey &&
              stale.seq <= completed.maxCommittedSeq
            ) {
              try {
                pendingStore.delete(key);
              } catch {
                // ignore inside tx
              }
            }
          };
          return;
        }

        const existingReq = pendingStore.get(key);
        existingReq.onsuccess = () => {
          const existing = existingReq.result;
          if (
            isValidPendingEntry(existing) &&
            existing.generationKey === entry.generationKey &&
            existing.seq > entry.seq
          ) {
            pendingStore.put(
              { ...existing, hasMedia: existing.hasMedia || entry.hasMedia },
              key
            );
          } else {
            pendingStore.put({ ...entry }, key);
          }
        };
      };
      tx.oncomplete = () => resolve({ ok: true, skippedAlreadyCommitted: skipped });
      tx.onerror = () => resolve({ ok: false, skippedAlreadyCommitted: false });
      tx.onabort = () => resolve({ ok: false, skippedAlreadyCommitted: false });
    } catch {
      resolve({ ok: false, skippedAlreadyCommitted: false });
    }
  });
}

async function commitAndDeletePendingEntryInIDB(
  key: string,
  tabId: string,
  scope: MediaSyncScope,
  generationKey: string,
  seq: number
): Promise<boolean> {
  const db = await openMediaSyncIDB();
  if (!db) return mediaSyncIdbSupported === false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction([MEDIA_SYNC_IDB_STORE, MEDIA_SYNC_COMPLETED_IDB_STORE], 'readwrite');
      const pendingStore = tx.objectStore(MEDIA_SYNC_IDB_STORE);
      const completedStore = tx.objectStore(MEDIA_SYNC_COMPLETED_IDB_STORE);

      const completedReq = completedStore.get(key);
      completedReq.onsuccess = () => {
        const prev = completedReq.result;
        const nextMax =
          isValidCompletedEntry(prev) && prev.generationKey === generationKey
            ? Math.max(prev.maxCommittedSeq, seq)
            : seq;
        completedStore.put(
          {
            tabId,
            scope,
            generationKey,
            maxCommittedSeq: nextMax,
            updatedAt: Date.now(),
          } satisfies SharedMediaCompletedEntry,
          key
        );
      };

      const pendingReq = pendingStore.get(key);
      pendingReq.onsuccess = () => {
        const existing = pendingReq.result;
        if (
          !existing ||
          !isValidPendingEntry(existing) ||
          (existing.generationKey === generationKey && existing.seq <= seq)
        ) {
          try {
            pendingStore.delete(key);
          } catch {
            // tx abort/error reports false
          }
        }
      };

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function deletePendingKeyFromIDB(key: string): Promise<boolean> {
  const db = await openMediaSyncIDB();
  if (!db) return mediaSyncIdbSupported === false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_SYNC_IDB_STORE, 'readwrite');
      const store = tx.objectStore(MEDIA_SYNC_IDB_STORE);
      store.delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function clearAllMarkersInIDB(): Promise<boolean> {
  const db = await openMediaSyncIDB();
  if (!db) return mediaSyncIdbSupported === false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction([MEDIA_SYNC_IDB_STORE, MEDIA_SYNC_COMPLETED_IDB_STORE], 'readwrite');
      const pendingStore = tx.objectStore(MEDIA_SYNC_IDB_STORE);
      const completedStore = tx.objectStore(MEDIA_SYNC_COMPLETED_IDB_STORE);
      if (typeof pendingStore.clear === 'function') pendingStore.clear();
      if (typeof completedStore.clear === 'function') completedStore.clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function readAllMarkersFromIDBStrict(): Promise<{
  ok: boolean;
  blocked: boolean;
  supported: boolean;
  pending: Array<{ key: string; entry: SharedMediaPendingEntry }>;
  completed: Array<{ key: string; entry: SharedMediaCompletedEntry }>;
}> {
  if (!hasBrowserIndexedDB()) {
    return { ok: true, blocked: false, supported: false, pending: [], completed: [] };
  }
  const db = await openMediaSyncIDB();
  if (!db) {
    if (
      mediaSyncIdbSupported === false &&
      mediaSyncIdbFactoryRef === window.indexedDB &&
      !mediaSyncIdbOpenFailed &&
      !mediaSyncIdbUpgradeBlocked
    ) {
      return { ok: true, blocked: false, supported: false, pending: [], completed: [] };
    }
    return {
      ok: false,
      blocked: mediaSyncIdbUpgradeBlocked,
      supported: true,
      pending: [],
      completed: [],
    };
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction([MEDIA_SYNC_IDB_STORE, MEDIA_SYNC_COMPLETED_IDB_STORE], 'readonly');
      const pendingStore = tx.objectStore(MEDIA_SYNC_IDB_STORE);
      const completedStore = tx.objectStore(MEDIA_SYNC_COMPLETED_IDB_STORE);
      let pendingRaw: unknown[] | null = null;
      let completedRaw: unknown[] | null = null;
      let settled = false;

      const fail = () => {
        if (settled) return;
        settled = true;
        resolve({ ok: false, blocked: false, supported: true, pending: [], completed: [] });
      };

      const finishIfReady = () => {
        if (settled || pendingRaw === null || completedRaw === null) return;
        const pending: Array<{ key: string; entry: SharedMediaPendingEntry }> = [];
        for (const item of pendingRaw) {
          if (!isValidPendingEntry(item)) {
            fail();
            return;
          }
          pending.push({ key: `${item.tabId}:${item.scope}`, entry: { ...item } });
        }
        const completed: Array<{ key: string; entry: SharedMediaCompletedEntry }> = [];
        for (const item of completedRaw) {
          if (!isValidCompletedEntry(item)) {
            fail();
            return;
          }
          completed.push({ key: `${item.tabId}:${item.scope}`, entry: { ...item } });
        }
        settled = true;
        resolve({ ok: true, blocked: false, supported: true, pending, completed });
      };

      const pReq = pendingStore.getAll();
      pReq.onsuccess = () => {
        if (!Array.isArray(pReq.result)) {
          fail();
          return;
        }
        pendingRaw = pReq.result;
        finishIfReady();
      };
      pReq.onerror = fail;

      const cReq = completedStore.getAll();
      cReq.onsuccess = () => {
        if (!Array.isArray(cReq.result)) {
          fail();
          return;
        }
        completedRaw = cReq.result;
        finishIfReady();
      };
      cReq.onerror = fail;

      tx.onabort = fail;
      tx.onerror = fail;
    } catch {
      resolve({ ok: false, blocked: false, supported: true, pending: [], completed: [] });
    }
  });
}

function cachePendingUrl(key: string): string {
  return `${CACHE_PENDING_PREFIX}${encodeURIComponent(key)}`;
}

function cacheCompletedUrl(key: string): string {
  return `${CACHE_COMPLETED_PREFIX}${encodeURIComponent(key)}`;
}

async function readCacheJson(cache: Cache, url: string): Promise<{ exists: boolean; ok: boolean; value: unknown }> {
  try {
    const res = await cache.match(url);
    if (!res) return { exists: false, ok: true, value: null };
    const text = await res.text();
    return { exists: true, ok: true, value: JSON.parse(text) };
  } catch {
    return { exists: true, ok: false, value: null };
  }
}

async function putCacheJson(cache: Cache, url: string, payload: unknown): Promise<boolean> {
  try {
    await cache.put(
      url,
      new Response(JSON.stringify(payload), {
        headers: { 'Content-Type': 'application/json' },
      })
    );
    return true;
  } catch {
    return false;
  }
}

async function putPendingEntryToCache(
  key: string,
  entry: SharedMediaPendingEntry
): Promise<{ ok: boolean; skippedAlreadyCommitted: boolean }> {
  const cache = await openMediaSyncCache();
  if (!cache) return { ok: false, skippedAlreadyCommitted: false };

  const cRes = await readCacheJson(cache, cacheCompletedUrl(key));
  if (
    cRes.exists &&
    cRes.ok &&
    isValidCompletedEntry(cRes.value) &&
    cRes.value.generationKey === entry.generationKey &&
    cRes.value.maxCommittedSeq >= entry.seq
  ) {
    const pRes = await readCacheJson(cache, cachePendingUrl(key));
    if (
      pRes.exists &&
      pRes.ok &&
      isValidPendingEntry(pRes.value) &&
      pRes.value.generationKey === cRes.value.generationKey &&
      pRes.value.seq <= cRes.value.maxCommittedSeq
    ) {
      await cache.delete(cachePendingUrl(key)).catch(() => false);
    }
    return { ok: true, skippedAlreadyCommitted: true };
  }

  const pRes = await readCacheJson(cache, cachePendingUrl(key));
  const payload =
    pRes.exists &&
    pRes.ok &&
    isValidPendingEntry(pRes.value) &&
    pRes.value.generationKey === entry.generationKey &&
    pRes.value.seq > entry.seq
      ? { ...pRes.value, hasMedia: pRes.value.hasMedia || entry.hasMedia }
      : { ...entry };
  const ok = await putCacheJson(cache, cachePendingUrl(key), payload);
  return { ok, skippedAlreadyCommitted: false };
}

async function commitAndDeletePendingEntryInCache(
  key: string,
  tabId: string,
  scope: MediaSyncScope,
  generationKey: string,
  seq: number
): Promise<boolean> {
  const cache = await openMediaSyncCache();
  if (!cache) return !hasWindowCacheStorage();

  const cRes = await readCacheJson(cache, cacheCompletedUrl(key));
  const nextMax =
    cRes.exists &&
    cRes.ok &&
    isValidCompletedEntry(cRes.value) &&
    cRes.value.generationKey === generationKey
      ? Math.max(cRes.value.maxCommittedSeq, seq)
      : seq;
  const wroteCompleted = await putCacheJson(cache, cacheCompletedUrl(key), {
    tabId,
    scope,
    generationKey,
    maxCommittedSeq: nextMax,
    updatedAt: Date.now(),
  } satisfies SharedMediaCompletedEntry);
  if (!wroteCompleted) return false;

  const pRes = await readCacheJson(cache, cachePendingUrl(key));
  if (
    pRes.exists &&
    (!pRes.ok ||
      !isValidPendingEntry(pRes.value) ||
      (pRes.value.generationKey === generationKey && pRes.value.seq <= seq))
  ) {
    try {
      await cache.delete(cachePendingUrl(key));
    } catch {
      return false;
    }
  }
  return true;
}

async function deletePendingKeyFromCache(key: string): Promise<boolean> {
  const cache = await openMediaSyncCache();
  if (!cache) return !hasWindowCacheStorage();
  try {
    await cache.delete(cachePendingUrl(key));
    return true;
  } catch {
    return false;
  }
}

async function clearAllMarkersInCache(): Promise<boolean> {
  const cache = await openMediaSyncCache();
  if (!cache) return !hasWindowCacheStorage();
  try {
    const reqs = await cache.keys();
    for (const req of reqs) {
      let pathname = '';
      try {
        pathname = new URL(req.url).pathname;
      } catch {
        pathname = req.url;
      }
      if (pathname.startsWith(CACHE_ROOT_PREFIX)) {
        await cache.delete(req);
      }
    }
    return true;
  } catch {
    return false;
  }
}

async function readAllMarkersFromCacheStrict(): Promise<{
  ok: boolean;
  supported: boolean;
  pending: Array<{ key: string; entry: SharedMediaPendingEntry }>;
  completed: Array<{ key: string; entry: SharedMediaCompletedEntry }>;
}> {
  if (!hasWindowCacheStorage()) {
    return { ok: true, supported: false, pending: [], completed: [] };
  }
  const cache = await openMediaSyncCache();
  if (!cache) {
    return { ok: false, supported: true, pending: [], completed: [] };
  }
  try {
    const reqs = await cache.keys();
    const pending: Array<{ key: string; entry: SharedMediaPendingEntry }> = [];
    const completed: Array<{ key: string; entry: SharedMediaCompletedEntry }> = [];
    for (const req of reqs) {
      let pathname = '';
      try {
        pathname = new URL(req.url).pathname;
      } catch {
        pathname = req.url;
      }
      if (pathname.startsWith(CACHE_PENDING_PREFIX)) {
        const res = await cache.match(req);
        if (!res) continue;
        const parsed = JSON.parse(await res.text());
        if (!isValidPendingEntry(parsed)) {
          return { ok: false, supported: true, pending: [], completed: [] };
        }
        pending.push({ key: `${parsed.tabId}:${parsed.scope}`, entry: { ...parsed } });
      } else if (pathname.startsWith(CACHE_COMPLETED_PREFIX)) {
        const res = await cache.match(req);
        if (!res) continue;
        const parsed = JSON.parse(await res.text());
        if (!isValidCompletedEntry(parsed)) {
          return { ok: false, supported: true, pending: [], completed: [] };
        }
        completed.push({ key: `${parsed.tabId}:${parsed.scope}`, entry: { ...parsed } });
      }
    }
    return { ok: true, supported: true, pending, completed };
  } catch {
    return { ok: false, supported: true, pending: [], completed: [] };
  }
}

function readStateStrict(): { ok: boolean; state: SharedMediaSyncState; exists: boolean } {
  if (typeof window === 'undefined') {
    return { ok: true, state: emptyState(), exists: false };
  }
  if (!window.localStorage) {
    return { ok: false, state: emptyState(), exists: false };
  }
  try {
    const raw = window.localStorage.getItem(MEDIA_SYNC_STATE_LS_KEY);
    if (raw === null) return { ok: true, state: emptyState(), exists: false };
    const parsed = JSON.parse(raw) as Partial<SharedMediaSyncState>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, state: emptyState(), exists: true };
    }
    const pending: Record<string, SharedMediaPendingEntry> = {};
    if (parsed.pending !== undefined) {
      if (!parsed.pending || typeof parsed.pending !== 'object' || Array.isArray(parsed.pending)) {
        return { ok: false, state: emptyState(), exists: true };
      }
      for (const [k, v] of Object.entries(parsed.pending)) {
        if (!isValidPendingEntry(v)) {
          return { ok: false, state: emptyState(), exists: true };
        }
        pending[k] = { ...v };
      }
    }
    return {
      ok: true,
      exists: true,
      state: {
        generationKey: typeof parsed.generationKey === 'string' ? parsed.generationKey : '',
        committedRevision:
          typeof parsed.committedRevision === 'number' && Number.isFinite(parsed.committedRevision)
            ? parsed.committedRevision
            : 0,
        pending,
      },
    };
  } catch {
    return { ok: false, state: emptyState(), exists: false };
  }
}

function writeStateVerified(state: SharedMediaSyncState): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    const serialized = JSON.stringify(state);
    window.localStorage.setItem(MEDIA_SYNC_STATE_LS_KEY, serialized);
    return window.localStorage.getItem(MEDIA_SYNC_STATE_LS_KEY) === serialized;
  } catch {
    return false;
  }
}

function probeLocalStorageWritable(): boolean {
  if (typeof window === 'undefined') return true;
  if (!window.localStorage) return false;
  const token = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    window.localStorage.setItem(MEDIA_SYNC_PROBE_LS_KEY, token);
    const readBack = window.localStorage.getItem(MEDIA_SYNC_PROBE_LS_KEY);
    if (typeof window.localStorage.removeItem === 'function') {
      window.localStorage.removeItem(MEDIA_SYNC_PROBE_LS_KEY);
    }
    return readBack === token;
  } catch {
    return false;
  }
}

function getLockManager(): LockManager | null {
  if (
    typeof navigator !== 'undefined' &&
    navigator.locks &&
    typeof navigator.locks.request === 'function'
  ) {
    return navigator.locks;
  }
  return null;
}

function isConfirmedRemoteCommitted(key: string, generationKey: string, seq: number): boolean {
  const prev = observedRemoteCommitted.get(key);
  return Boolean(prev && prev.generationKey === generationKey && prev.maxCommittedSeq >= seq);
}

function recordObservedRemoteCommitted(key: string, generationKey: string, seq: number): void {
  const prev = observedRemoteCommitted.get(key);
  const nextMax =
    prev && prev.generationKey === generationKey ? Math.max(prev.maxCommittedSeq, seq) : seq;
  observedRemoteCommitted.set(key, { generationKey, maxCommittedSeq: nextMax });
}

function markScopeDurableConfirmedIfCurrent(
  scope: MediaSyncScope,
  generationKey: string,
  seq: number,
  opEpoch: number
): void {
  if (opEpoch !== mediaSyncEpoch) return;
  const current = localPendingEntries.get(scope);
  if (!current || current.generationKey !== generationKey || current.seq !== seq) return;
  if (unconfirmedDurableScopes.delete(scope)) {
    emitPersistenceStatus();
  }
}

function handleChannelMessage(ev: MessageEvent): void {
  const data = ev.data as MediaSyncChannelMessage | null | undefined;
  if (!data || typeof data !== 'object') return;
  const myTabId = getCurrentTabId();

  if (data.type === 'media-pending') {
    const entry = data.entry;
    if (!isValidPendingEntry(entry) || entry.tabId === myTabId) return;
    const key = `${entry.tabId}:${entry.scope}`;
    if (isConfirmedRemoteCommitted(key, entry.generationKey, entry.seq)) return;

    const prev = observedRemotePending.get(key);
    const prevSameGen = prev && prev.generationKey === entry.generationKey ? prev : null;
    const merged: SharedMediaPendingEntry = {
      tabId: entry.tabId,
      scope: entry.scope,
      generationKey: entry.generationKey,
      seq: prevSameGen ? Math.max(prevSameGen.seq, entry.seq) : entry.seq,
      hasMedia: entry.hasMedia || Boolean(prevSameGen?.hasMedia),
      startedAt: prevSameGen ? Math.min(prevSameGen.startedAt, entry.startedAt) : entry.startedAt,
      heartbeatAt: prevSameGen
        ? Math.max(prevSameGen.heartbeatAt, entry.heartbeatAt)
        : entry.heartbeatAt,
    };
    observedRemotePending.set(key, merged);
    observedRemoteRevision += 1;

    if (!data.lsPublished) {
      if (canUseMediaSyncIDB()) {
        void enqueueIdbMarkerOp(async () => {
          if (isConfirmedRemoteCommitted(key, merged.generationKey, merged.seq)) return;
          const current = observedRemotePending.get(key);
          if (!current || current.generationKey !== merged.generationKey || current.seq !== merged.seq) {
            return;
          }
          await putPendingEntryToIDB(key, merged);
        });
      }
      if (hasWindowCacheStorage()) {
        void enqueueCacheMarkerOp(async () => {
          if (isConfirmedRemoteCommitted(key, merged.generationKey, merged.seq)) return;
          const current = observedRemotePending.get(key);
          if (!current || current.generationKey !== merged.generationKey || current.seq !== merged.seq) {
            return;
          }
          await putPendingEntryToCache(key, merged);
        });
      }
    }
    return;
  }

  if (data.type === 'media-committed') {
    if (data.tabId === myTabId) return;
    const key = `${data.tabId}:${data.scope}`;
    recordObservedRemoteCommitted(key, data.generationKey, data.seq);
    const existing = observedRemotePending.get(key);
    if (existing && existing.generationKey === data.generationKey && existing.seq <= data.seq) {
      observedRemotePending.delete(key);
    }
    observedRemoteRevision += 1;

    if (canUseMediaSyncIDB()) {
      void enqueueIdbMarkerOp(async () => {
        await commitAndDeletePendingEntryInIDB(
          key,
          data.tabId,
          data.scope,
          data.generationKey,
          data.seq
        );
      });
    }
    if (hasWindowCacheStorage()) {
      void enqueueCacheMarkerOp(async () => {
        await commitAndDeletePendingEntryInCache(
          key,
          data.tabId,
          data.scope,
          data.generationKey,
          data.seq
        );
      });
    }
    return;
  }

  if (data.type === 'media-cleared') {
    if (data.tabId === myTabId || !Array.isArray(data.scopes)) return;
    for (const scope of data.scopes) {
      if (scope === 'chat' || scope === 'overlay') {
        observedRemotePending.delete(`${data.tabId}:${scope}`);
      }
    }
    return;
  }

  if (data.type === 'media-generation-reset') {
    if (data.tabId === myTabId || typeof data.generationKey !== 'string') return;
    for (const [key, entry] of observedRemotePending.entries()) {
      if (entry.generationKey !== data.generationKey) observedRemotePending.delete(key);
    }
    for (const [key, comp] of observedRemoteCommitted.entries()) {
      if (comp.generationKey !== data.generationKey) observedRemoteCommitted.delete(key);
    }
    observedRemoteRevision += 1;
    return;
  }

  if (data.type === 'media-sync-query') {
    if (data.fromTabId === myTabId) return;
    for (const [scope, entry] of localPendingEntries.entries()) {
      postSyncMessage({
        type: 'media-pending',
        entry,
        lsPublished: !localUnpublishedScopes.has(scope),
      });
    }
    for (const entry of observedRemotePending.values()) {
      if (entry.hasMedia) {
        postSyncMessage({
          type: 'media-pending',
          entry,
          lsPublished: false,
        });
      }
    }
  }
}

function ensureSyncChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel !== 'function') return null;
  if (syncChannel) return syncChannel;
  try {
    const ch = new BroadcastChannel(MEDIA_SYNC_CHANNEL_NAME);
    ch.addEventListener('message', handleChannelMessage);
    if (typeof (ch as unknown as { unref?: () => void }).unref === 'function') {
      (ch as unknown as { unref: () => void }).unref();
    }
    syncChannel = ch;
    return ch;
  } catch {
    return null;
  }
}

function closeSyncChannel(): void {
  if (!syncChannel) return;
  try {
    syncChannel.removeEventListener('message', handleChannelMessage);
    syncChannel.close();
  } catch {
    // ignore close errors
  }
  syncChannel = null;
}

function postSyncMessage(message: MediaSyncChannelMessage): void {
  const ch = ensureSyncChannel();
  if (!ch) return;
  try {
    ch.postMessage(message);
  } catch {
    // ignore closed/restricted channel errors
  }
}

export function initMediaSyncCoordination(): void {
  if (typeof window === 'undefined') return;
  const ch = ensureSyncChannel();
  void openMediaSyncIDB();
  void openMediaSyncCache();
  if (!ch) return;
  postSyncMessage({
    type: 'media-sync-query',
    fromTabId: getCurrentTabId(),
  });
}

function mergeLocalEntriesIntoState(state: SharedMediaSyncState, now: number): boolean {
  let changed = false;
  const tabId = getCurrentTabId();
  for (const [scope, localEntry] of localPendingEntries.entries()) {
    const key = `${tabId}:${scope}`;
    localEntry.heartbeatAt = now;
    if (state.generationKey && state.generationKey !== localEntry.generationKey) {
      for (const [existingKey, existingEntry] of Object.entries(state.pending)) {
        if (existingEntry.generationKey !== localEntry.generationKey) {
          delete state.pending[existingKey];
        }
      }
    }
    const existing = state.pending[key];
    const prevSameGen =
      existing && existing.generationKey === localEntry.generationKey ? existing : null;
    state.generationKey = localEntry.generationKey;
    state.pending[key] = {
      tabId,
      scope,
      generationKey: localEntry.generationKey,
      seq: prevSameGen ? Math.max(prevSameGen.seq, localEntry.seq) : localEntry.seq,
      hasMedia: localEntry.hasMedia || Boolean(prevSameGen?.hasMedia),
      startedAt: prevSameGen ? Math.min(prevSameGen.startedAt, localEntry.startedAt) : localEntry.startedAt,
      heartbeatAt: now,
    };
    changed = true;
  }
  return changed;
}

function ensureLocalLivenessResources(): void {
  const lockManager = getLockManager();
  const tabId = getCurrentTabId();

  if (lockManager && !sharedLockHeld && !sharedLockAcquiring) {
    const holdId = ++sharedLockHoldSeq;
    sharedLockAcquiring = true;
    sharedLockFailed = false;
    const p = lockManager
      .request(MEDIA_ACTIVE_WRITER_LOCK_NAME, { mode: 'shared' }, async () => {
        if (
          holdId !== sharedLockHoldSeq ||
          (activeLocalPendingScopes.size === 0 && pendingCleanupCount === 0)
        ) {
          if (holdId === sharedLockHoldSeq) {
            sharedLockAcquiring = false;
            flushSharedLockWaiters();
          }
          return;
        }
        sharedLockAcquiring = false;
        sharedLockHeld = true;
        flushSharedLockWaiters();
        await new Promise<void>((resolve) => {
          releaseSharedLock = resolve;
        });
        if (holdId === sharedLockHoldSeq) {
          sharedLockHeld = false;
          releaseSharedLock = null;
        }
      })
      .catch(() => {
        if (holdId === sharedLockHoldSeq) {
          sharedLockAcquiring = false;
          sharedLockHeld = false;
          sharedLockFailed = true;
          releaseSharedLock = null;
          flushSharedLockWaiters();
        }
      })
      .finally(() => {
        if (sharedLockPromise === p) sharedLockPromise = null;
      });
    sharedLockPromise = p;
  }

  if (lockManager && !livenessLockHeld && !livenessLockAcquiring) {
    const holdId = ++livenessLockHoldSeq;
    livenessLockAcquiring = true;
    const p = lockManager
      .request(`${WRITER_LOCK_PREFIX}${tabId}`, { mode: 'exclusive' }, async () => {
        if (
          holdId !== livenessLockHoldSeq ||
          (activeLocalPendingScopes.size === 0 && pendingCleanupCount === 0)
        ) {
          if (holdId === livenessLockHoldSeq) livenessLockAcquiring = false;
          return;
        }
        livenessLockAcquiring = false;
        livenessLockHeld = true;
        await new Promise<void>((resolve) => {
          releaseLivenessLock = resolve;
        });
        if (holdId === livenessLockHoldSeq) {
          livenessLockHeld = false;
          releaseLivenessLock = null;
        }
      })
      .catch(() => {
        if (holdId === livenessLockHoldSeq) {
          livenessLockAcquiring = false;
          livenessLockHeld = false;
          releaseLivenessLock = null;
        }
      })
      .finally(() => {
        if (livenessLockPromise === p) livenessLockPromise = null;
      });
    livenessLockPromise = p;
  }

  if (heartbeatTimer === null) {
    const timer = setInterval(() => {
      if (activeLocalPendingScopes.size === 0) {
        if (pendingCleanupCount === 0) stopLocalLivenessResources();
        return;
      }
      const now = Date.now();
      for (const [scope, entry] of localPendingEntries.entries()) {
        entry.heartbeatAt = now;
        postSyncMessage({
          type: 'media-pending',
          entry,
          lsPublished: !localUnpublishedScopes.has(scope),
        });
      }
      const readRes = readStateStrict();
      if (readRes.ok) {
        const state = readRes.state;
        const changed = mergeLocalEntriesIntoState(state, now);
        if (changed && writeStateVerified(state)) {
          localUnpublishedScopes.clear();
          unconfirmedDurableScopes.clear();
          uncoordinatedPendingGenerationKey = null;
          emitPersistenceStatus();
        }
      }
    }, WRITER_HEARTBEAT_INTERVAL_MS);
    if (typeof (timer as unknown as { unref?: () => void }).unref === 'function') {
      (timer as unknown as { unref: () => void }).unref();
    }
    heartbeatTimer = timer;
  }
}

function stopLocalLivenessResources(): void {
  if (heartbeatTimer !== null) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  sharedLockHoldSeq += 1;
  sharedLockAcquiring = false;
  sharedLockHeld = false;
  sharedLockFailed = false;
  if (releaseSharedLock) {
    const release = releaseSharedLock;
    releaseSharedLock = null;
    release();
  }
  flushSharedLockWaiters();

  livenessLockHoldSeq += 1;
  livenessLockAcquiring = false;
  livenessLockHeld = false;
  if (releaseLivenessLock) {
    const release = releaseLivenessLock;
    releaseLivenessLock = null;
    release();
  }
}

export async function waitForLocalMediaWriterLock(): Promise<boolean> {
  if (activeLocalPendingScopes.size === 0) return true;
  if (!getLockManager()) return true;
  if (sharedLockHeld) return true;
  if (sharedLockFailed) return false;
  if (!sharedLockAcquiring) ensureLocalLivenessResources();
  if (sharedLockAcquiring) {
    await new Promise<void>((resolve) => {
      sharedLockWaiters.push(resolve);
    });
  }
  return sharedLockHeld || activeLocalPendingScopes.size === 0;
}

async function waitForLocalMediaLocksReleased(): Promise<void> {
  if (activeLocalPendingScopes.size > 0 || pendingCleanupCount > 0) return;
  const pending: Promise<void>[] = [];
  if (sharedLockPromise) pending.push(sharedLockPromise);
  if (livenessLockPromise) pending.push(livenessLockPromise);
  if (pending.length > 0) await Promise.allSettled(pending);
}

export function announceSharedMediaPending(params: {
  scope: MediaSyncScope;
  generationKey: string;
  seq: number;
  hasMedia: boolean;
}): SharedMediaAnnounceResult {
  if (typeof window === 'undefined') {
    return { lsPublished: false, hasWebLocks: false, hasBroadcastChannel: false, coordinated: true };
  }
  const ch = ensureSyncChannel();
  const tabId = getCurrentTabId();
  const now = Date.now();
  const key = `${tabId}:${params.scope}`;
  const opEpoch = mediaSyncEpoch;

  const readRes = readStateStrict();
  const state = readRes.ok ? readRes.state : emptyState();

  const localPrev = localPendingEntries.get(params.scope);
  const localPrevSameGen =
    localPrev && localPrev.generationKey === params.generationKey ? localPrev : null;
  const lsPrev = readRes.ok ? state.pending[key] : undefined;
  const lsPrevSameGen =
    lsPrev && lsPrev.generationKey === params.generationKey ? lsPrev : null;

  const entry: SharedMediaPendingEntry = {
    tabId,
    scope: params.scope,
    generationKey: params.generationKey,
    seq: params.seq,
    hasMedia: Boolean(params.hasMedia || localPrevSameGen?.hasMedia || lsPrevSameGen?.hasMedia),
    startedAt: now,
    heartbeatAt: now,
  };

  localPendingEntries.set(params.scope, entry);
  activeLocalPendingScopes.add(params.scope);

  let lsPublished = false;
  if (readRes.ok) {
    if (state.generationKey && state.generationKey !== params.generationKey) {
      for (const [existingKey, existingEntry] of Object.entries(state.pending)) {
        if (existingEntry.generationKey !== params.generationKey) {
          delete state.pending[existingKey];
        }
      }
    }
    state.generationKey = params.generationKey;
    state.pending[key] = { ...entry };
    lsPublished = writeStateVerified(state);
  }

  if (lsPublished) {
    localUnpublishedScopes.delete(params.scope);
    unconfirmedDurableScopes.delete(params.scope);
  } else {
    localUnpublishedScopes.add(params.scope);
    unconfirmedDurableScopes.add(params.scope);
  }

  if (canUseMediaSyncIDB()) {
    void enqueueIdbMarkerOp(async () => {
      const current = localPendingEntries.get(params.scope);
      if (!current || current.generationKey !== entry.generationKey || current.seq !== entry.seq) {
        return;
      }
      const res = await putPendingEntryToIDB(key, entry);
      if (res.ok && !res.skippedAlreadyCommitted) {
        markScopeDurableConfirmedIfCurrent(params.scope, entry.generationKey, entry.seq, opEpoch);
      }
    });
  }

  if (hasWindowCacheStorage()) {
    void enqueueCacheMarkerOp(async () => {
      const current = localPendingEntries.get(params.scope);
      if (!current || current.generationKey !== entry.generationKey || current.seq !== entry.seq) {
        return;
      }
      const res = await putPendingEntryToCache(key, entry);
      if (res.ok && !res.skippedAlreadyCommitted) {
        markScopeDurableConfirmedIfCurrent(params.scope, entry.generationKey, entry.seq, opEpoch);
      }
    });
  }

  ensureLocalLivenessResources();
  postSyncMessage({ type: 'media-pending', entry, lsPublished });

  const hasWebLocks = Boolean(getLockManager());
  const coordinated = lsPublished || hasWebLocks;
  if (!coordinated) {
    uncoordinatedPendingGenerationKey = params.generationKey;
  } else if (lsPublished && uncoordinatedPendingGenerationKey === params.generationKey) {
    uncoordinatedPendingGenerationKey = null;
  }

  emitPersistenceStatus();
  return {
    lsPublished,
    hasWebLocks,
    hasBroadcastChannel: Boolean(ch),
    coordinated,
  };
}

export function markSharedMediaCommitted(params: {
  scope: MediaSyncScope;
  generationKey: string;
  seq: number;
}): void {
  if (typeof window === 'undefined') return;
  ensureSyncChannel();
  const tabId = getCurrentTabId();
  const key = `${tabId}:${params.scope}`;
  const opEpoch = mediaSyncEpoch;

  const readRes = readStateStrict();
  let lsCleared = false;
  if (readRes.ok) {
    const state = readRes.state;
    if (!state.generationKey || state.generationKey === params.generationKey) {
      state.generationKey = params.generationKey;
    }
    state.committedRevision += 1;
    const existing = state.pending[key];
    const clearedInLs =
      !existing || (existing.generationKey === params.generationKey && existing.seq <= params.seq);
    if (existing && clearedInLs) delete state.pending[key];
    lsCleared = writeStateVerified(state) && clearedInLs;
  }

  const localExisting = localPendingEntries.get(params.scope);
  const clearedCurrent =
    !localExisting ||
    (localExisting.generationKey === params.generationKey && localExisting.seq <= params.seq);

  if (clearedCurrent) {
    localPendingEntries.delete(params.scope);
    localUnpublishedScopes.delete(params.scope);
    unconfirmedDurableScopes.delete(params.scope);
    activeLocalPendingScopes.delete(params.scope);

    const useIdb = canUseMediaSyncIDB();
    const useCache = hasWindowCacheStorage();
    const totalCleanups = (useIdb ? 1 : 0) + (useCache ? 1 : 0);

    if (totalCleanups > 0) {
      let remainingForThisCommit = totalCleanups;
      pendingCleanupCount += totalCleanups;
      const onBackendVerified = () => {
        pendingCleanupCount = Math.max(0, pendingCleanupCount - 1);
        remainingForThisCommit -= 1;
        if (remainingForThisCommit <= 0) {
          if (activeLocalPendingScopes.size === 0 && pendingCleanupCount === 0) {
            uncoordinatedPendingGenerationKey = null;
            stopLocalLivenessResources();
          }
          emitPersistenceStatus();
          postSyncMessage({
            type: 'media-committed',
            tabId,
            scope: params.scope,
            generationKey: params.generationKey,
            seq: params.seq,
          });
        }
      };

      if (useIdb) {
        runVerifiedCleanupWithRetry(
          () =>
            commitAndDeletePendingEntryInIDB(
              key,
              tabId,
              params.scope,
              params.generationKey,
              params.seq
            ),
          enqueueIdbMarkerOp,
          opEpoch,
          onBackendVerified
        );
      }
      if (useCache) {
        runVerifiedCleanupWithRetry(
          () =>
            commitAndDeletePendingEntryInCache(
              key,
              tabId,
              params.scope,
              params.generationKey,
              params.seq
            ),
          enqueueCacheMarkerOp,
          opEpoch,
          onBackendVerified
        );
      }
      emitPersistenceStatus();
      return;
    }

    if (activeLocalPendingScopes.size === 0 && pendingCleanupCount === 0) {
      uncoordinatedPendingGenerationKey = null;
      stopLocalLivenessResources();
    }
  } else if (lsCleared) {
    localUnpublishedScopes.delete(params.scope);
  }

  emitPersistenceStatus();
  postSyncMessage({
    type: 'media-committed',
    tabId,
    scope: params.scope,
    generationKey: params.generationKey,
    seq: params.seq,
  });
}

export function resetLocalMediaSyncScopeForTests(scope?: MediaSyncScope): void {
  const scopesToClear: MediaSyncScope[] = scope ? [scope] : ['chat', 'overlay'];
  for (const s of scopesToClear) {
    localPendingEntries.delete(s);
    localUnpublishedScopes.delete(s);
    unconfirmedDurableScopes.delete(s);
    activeLocalPendingScopes.delete(s);
  }
  if (activeLocalPendingScopes.size === 0 && pendingCleanupCount === 0) {
    uncoordinatedPendingGenerationKey = null;
    stopLocalLivenessResources();
    detachBeforeUnloadGuard();
  }
}

export function clearLocalSharedMediaPending(scope?: MediaSyncScope): void {
  const tabId = getCurrentTabId();
  const scopesToClear: MediaSyncScope[] = scope ? [scope] : ['chat', 'overlay'];
  const opEpoch = mediaSyncEpoch;

  if (typeof window !== 'undefined' && window.localStorage) {
    const readRes = readStateStrict();
    if (readRes.ok) {
      const state = readRes.state;
      let changed = false;
      for (const s of scopesToClear) {
        const key = `${tabId}:${s}`;
        if (key in state.pending) {
          delete state.pending[key];
          changed = true;
        }
      }
      if (changed) writeStateVerified(state);
    }
  }

  for (const s of scopesToClear) {
    localPendingEntries.delete(s);
    localUnpublishedScopes.delete(s);
    unconfirmedDurableScopes.delete(s);
    activeLocalPendingScopes.delete(s);
  }

  const useIdb = canUseMediaSyncIDB();
  const useCache = hasWindowCacheStorage();
  const totalCleanups = (useIdb ? 1 : 0) + (useCache ? 1 : 0);
  if (totalCleanups > 0) {
    const keysToDelete = scopesToClear.map((s) => `${tabId}:${s}`);
    pendingCleanupCount += totalCleanups;
    const onDone = () => {
      pendingCleanupCount = Math.max(0, pendingCleanupCount - 1);
      if (activeLocalPendingScopes.size === 0 && pendingCleanupCount === 0) {
        uncoordinatedPendingGenerationKey = null;
        stopLocalLivenessResources();
      }
      emitPersistenceStatus();
    };
    if (useIdb) {
      void enqueueIdbMarkerOp(async () => {
        for (const k of keysToDelete) await deletePendingKeyFromIDB(k);
      }).finally(() => {
        if (opEpoch === mediaSyncEpoch) onDone();
      });
    }
    if (useCache) {
      void enqueueCacheMarkerOp(async () => {
        for (const k of keysToDelete) await deletePendingKeyFromCache(k);
      }).finally(() => {
        if (opEpoch === mediaSyncEpoch) onDone();
      });
    }
  } else if (activeLocalPendingScopes.size === 0 && pendingCleanupCount === 0) {
    uncoordinatedPendingGenerationKey = null;
    stopLocalLivenessResources();
  }

  emitPersistenceStatus();
  postSyncMessage({ type: 'media-cleared', tabId, scopes: scopesToClear });
}

export function resetSharedMediaSyncStateForGeneration(nextGenerationKey: string): void {
  if (typeof window === 'undefined') return;
  const readRes = readStateStrict();
  const prevRev = readRes.ok ? readRes.state.committedRevision : 0;
  writeStateVerified({
    generationKey: nextGenerationKey,
    committedRevision: prevRev + 1,
    pending: {},
  });

  localPendingEntries.clear();
  localUnpublishedScopes.clear();
  unconfirmedDurableScopes.clear();
  activeLocalPendingScopes.clear();
  uncoordinatedPendingGenerationKey = null;
  for (const [key, entry] of observedRemotePending.entries()) {
    if (entry.generationKey !== nextGenerationKey) observedRemotePending.delete(key);
  }
  for (const [key, comp] of observedRemoteCommitted.entries()) {
    if (comp.generationKey !== nextGenerationKey) observedRemoteCommitted.delete(key);
  }
  observedRemoteRevision += 1;
  stopLocalLivenessResources();
  emitPersistenceStatus();

  if (canUseMediaSyncIDB()) {
    void enqueueIdbMarkerOp(async () => {
      await clearAllMarkersInIDB();
    });
  }
  if (hasWindowCacheStorage()) {
    void enqueueCacheMarkerOp(async () => {
      await clearAllMarkersInCache();
    });
  }

  postSyncMessage({
    type: 'media-generation-reset',
    tabId: getCurrentTabId(),
    generationKey: nextGenerationKey,
  });
}

export function getSharedMediaCommittedRevision(generationKey: string): string {
  const readRes = readStateStrict();
  const key = readRes.state.generationKey || generationKey;
  return `${key}:${readRes.state.committedRevision}:${observedRemoteRevision}`;
}

function mergePendingEntry(
  target: Map<string, SharedMediaPendingEntry>,
  key: string,
  entry: SharedMediaPendingEntry
): void {
  const prev = target.get(key);
  if (!prev) {
    target.set(key, { ...entry });
    return;
  }
  target.set(key, {
    tabId: entry.tabId,
    scope: entry.scope,
    generationKey: entry.generationKey,
    seq: Math.max(prev.seq, entry.seq),
    hasMedia: prev.hasMedia || entry.hasMedia,
    startedAt: Math.min(prev.startedAt, entry.startedAt),
    heartbeatAt: Math.max(prev.heartbeatAt, entry.heartbeatAt),
  });
}

export async function inspectSharedMediaPendingForExport(
  generationKey: string,
  options?: { skipOriginLockProbe?: boolean }
): Promise<{
  status: SharedMediaInspectionStatus;
  pendingEntries: SharedMediaPendingEntry[];
}> {
  if (typeof window === 'undefined') return { status: 'clean', pendingEntries: [] };
  ensureSyncChannel();

  if (activeLocalPendingScopes.size > 0) {
    return { status: 'live_pending', pendingEntries: Array.from(localPendingEntries.values()) };
  }

  if (mediaSyncIdbUpgradeBlocked) {
    const dbProbe = await openMediaSyncIDB();
    if (!dbProbe && mediaSyncIdbUpgradeBlocked) {
      return { status: 'upgrade_blocked', pendingEntries: [] };
    }
  }

  await waitForLocalDurableMarkerOps(600);
  if (mediaSyncIdbUpgradeBlocked && activeLocalPendingScopes.size === 0) {
    return { status: 'upgrade_blocked', pendingEntries: [] };
  }
  await waitForLocalMediaLocksReleased();
  if (activeLocalPendingScopes.size > 0) {
    return { status: 'live_pending', pendingEntries: Array.from(localPendingEntries.values()) };
  }

  if (uncoordinatedPendingGenerationKey === generationKey) {
    return { status: 'coordination_unavailable', pendingEntries: [] };
  }

  const readRes = readStateStrict();
  if (!readRes.ok) return { status: 'coordination_unavailable', pendingEntries: [] };

  const lockManager = getLockManager();
  if (!options?.skipOriginLockProbe) {
    if (lockManager) {
      const originProbe = await lockManager
        .request(
          MEDIA_ACTIVE_WRITER_LOCK_NAME,
          { mode: 'exclusive', ifAvailable: true },
          async (lock) => (lock ? 'available' : 'held')
        )
        .catch(() => 'error' as const);
      if (originProbe === 'held') {
        if (mediaSyncIdbUpgradeBlocked) {
          return { status: 'upgrade_blocked', pendingEntries: [] };
        }
        if (pendingCleanupCount > 0) {
          const dbProbe = await openMediaSyncIDB();
          if (!dbProbe && mediaSyncIdbUpgradeBlocked) {
            return { status: 'upgrade_blocked', pendingEntries: [] };
          }
        }
        return { status: 'live_pending', pendingEntries: [] };
      }
      if (originProbe === 'error') return { status: 'coordination_unavailable', pendingEntries: [] };
    } else if (!probeLocalStorageWritable()) {
      return { status: 'coordination_unavailable', pendingEntries: [] };
    }
  }

  const [idbRes, cacheRes] = await Promise.all([
    readAllMarkersFromIDBStrict(),
    readAllMarkersFromCacheStrict(),
  ]);
  if (idbRes.blocked) {
    return { status: 'upgrade_blocked', pendingEntries: [] };
  }
  if (!idbRes.ok || !cacheRes.ok) {
    return { status: 'coordination_unavailable', pendingEntries: [] };
  }

  const durableCompletedMaxSeq = new Map<string, number>();
  for (const { key, entry } of idbRes.completed) {
    if (entry.generationKey !== generationKey) continue;
    durableCompletedMaxSeq.set(
      key,
      Math.max(durableCompletedMaxSeq.get(key) ?? -1, entry.maxCommittedSeq)
    );
  }
  for (const { key, entry } of cacheRes.completed) {
    if (entry.generationKey !== generationKey) continue;
    durableCompletedMaxSeq.set(
      key,
      Math.max(durableCompletedMaxSeq.get(key) ?? -1, entry.maxCommittedSeq)
    );
  }

  const idbPendingKeys = new Set<string>();
  const cachePendingKeys = new Set<string>();
  const mergedByKey = new Map<string, SharedMediaPendingEntry>();
  for (const [k, entry] of Object.entries(readRes.state.pending)) {
    if (entry.generationKey === generationKey) mergePendingEntry(mergedByKey, k, entry);
  }
  for (const { key, entry } of idbRes.pending) {
    idbPendingKeys.add(key);
    if (entry.generationKey === generationKey) mergePendingEntry(mergedByKey, key, entry);
  }
  for (const { key, entry } of cacheRes.pending) {
    cachePendingKeys.add(key);
    if (entry.generationKey === generationKey) mergePendingEntry(mergedByKey, key, entry);
  }
  for (const [k, entry] of observedRemotePending.entries()) {
    if (entry.generationKey === generationKey) mergePendingEntry(mergedByKey, k, entry);
  }

  if (mergedByKey.size === 0) return { status: 'clean', pendingEntries: [] };

  const myTabId = getCurrentTabId();
  let hasLive = false;
  let hasCrashed = false;
  let stateChanged = false;
  const surviving: SharedMediaPendingEntry[] = [];
  const idbDeletes: string[] = [];
  const cacheDeletes: string[] = [];

  for (const [key, entry] of mergedByKey.entries()) {
    const completedMax = durableCompletedMaxSeq.get(key);
    if (completedMax !== undefined && completedMax >= entry.seq) {
      // Proven committed by durable watermark — reconcile and remove stale pending record
      observedRemotePending.delete(key);
      if (key in readRes.state.pending) {
        delete readRes.state.pending[key];
        stateChanged = true;
      }
      if (idbRes.supported && idbPendingKeys.has(key)) idbDeletes.push(key);
      if (cacheRes.supported && cachePendingKeys.has(key)) cacheDeletes.push(key);
      continue;
    }

    if (entry.tabId === myTabId) {
      hasLive = true;
      surviving.push(entry);
      continue;
    }

    let isDead = false;
    if (lockManager) {
      const lockProbe = await lockManager
        .request(
          `${WRITER_LOCK_PREFIX}${entry.tabId}`,
          { mode: 'exclusive', ifAvailable: true },
          async (lock) => (lock ? 'available' : 'held')
        )
        .catch(() => 'error' as const);
      if (lockProbe === 'error') {
        return { status: 'coordination_unavailable', pendingEntries: Array.from(mergedByKey.values()) };
      }
      if (lockProbe === 'held') {
        hasLive = true;
      } else if (Date.now() - entry.startedAt < WRITER_LOCK_ACQUIRE_GRACE_MS) {
        hasLive = true;
      } else {
        isDead = true;
      }
    } else if (Date.now() - entry.heartbeatAt <= NO_LOCKS_HEARTBEAT_TTL_MS) {
      hasLive = true;
    } else {
      isDead = true;
    }

    if (isDead) {
      if (entry.hasMedia) {
        hasCrashed = true;
        surviving.push(entry);
        if (!(key in readRes.state.pending)) {
          readRes.state.generationKey = generationKey;
          readRes.state.pending[key] = { ...entry };
          stateChanged = true;
        }
        if (idbRes.supported && !idbPendingKeys.has(key)) {
          void enqueueIdbMarkerOp(async () => {
            await putPendingEntryToIDB(key, entry);
          });
        }
        if (cacheRes.supported && !cachePendingKeys.has(key)) {
          void enqueueCacheMarkerOp(async () => {
            await putPendingEntryToCache(key, entry);
          });
        }
      } else {
        observedRemotePending.delete(key);
        if (key in readRes.state.pending) {
          delete readRes.state.pending[key];
          stateChanged = true;
        }
        if (idbRes.supported && idbPendingKeys.has(key)) idbDeletes.push(key);
        if (cacheRes.supported && cachePendingKeys.has(key)) cacheDeletes.push(key);
      }
    } else {
      surviving.push(entry);
    }
  }

  if (idbDeletes.length > 0) {
    await enqueueIdbMarkerOp(async () => {
      for (const k of idbDeletes) await deletePendingKeyFromIDB(k);
    });
  }
  if (cacheDeletes.length > 0) {
    await enqueueCacheMarkerOp(async () => {
      for (const k of cacheDeletes) await deletePendingKeyFromCache(k);
    });
  }
  if (stateChanged) writeStateVerified(readRes.state);

  if (hasLive) return { status: 'live_pending', pendingEntries: surviving };
  return { status: hasCrashed ? 'crashed_pending' : 'clean', pendingEntries: surviving };
}

export async function withFullExportMediaBarrier<T>(
  generationKey: string,
  fn: (ctx: { snapshotRevBefore: string }) => Promise<T>
): Promise<
  | { ok: true; value: T }
  | { ok: false; status: Exclude<SharedMediaInspectionStatus, 'clean'> }
> {
  if (typeof window === 'undefined') {
    const value = await fn({ snapshotRevBefore: getSharedMediaCommittedRevision(generationKey) });
    return { ok: true, value };
  }

  if (activeLocalPendingScopes.size > 0) return { ok: false, status: 'live_pending' };
  if (mediaSyncIdbUpgradeBlocked) {
    const dbProbe = await openMediaSyncIDB();
    if (!dbProbe && mediaSyncIdbUpgradeBlocked) {
      return { ok: false, status: 'upgrade_blocked' };
    }
  }
  await waitForLocalDurableMarkerOps(600);
  if (mediaSyncIdbUpgradeBlocked && activeLocalPendingScopes.size === 0) {
    return { ok: false, status: 'upgrade_blocked' };
  }
  await waitForLocalMediaLocksReleased();
  if (activeLocalPendingScopes.size > 0) return { ok: false, status: 'live_pending' };

  const lockManager = getLockManager();
  if (lockManager) {
    let fnStarted = false;
    try {
      return await lockManager.request(
        MEDIA_ACTIVE_WRITER_LOCK_NAME,
        { mode: 'exclusive', ifAvailable: true },
        async (lock) => {
          if (!lock) {
            if (mediaSyncIdbUpgradeBlocked) {
              return { ok: false as const, status: 'upgrade_blocked' as const };
            }
            if (pendingCleanupCount > 0) {
              const dbProbe = await openMediaSyncIDB();
              if (!dbProbe && mediaSyncIdbUpgradeBlocked) {
                return { ok: false as const, status: 'upgrade_blocked' as const };
              }
            }
            return { ok: false as const, status: 'live_pending' as const };
          }
          const inspected = await inspectSharedMediaPendingForExport(generationKey, {
            skipOriginLockProbe: true,
          });
          if (inspected.status !== 'clean') return { ok: false as const, status: inspected.status };
          const snapshotRevBefore = getSharedMediaCommittedRevision(generationKey);
          fnStarted = true;
          const value = await fn({ snapshotRevBefore });
          return { ok: true as const, value };
        }
      );
    } catch (err) {
      if (fnStarted) throw err;
      return { ok: false, status: 'coordination_unavailable' };
    }
  }

  const inspected = await inspectSharedMediaPendingForExport(generationKey, {
    skipOriginLockProbe: true,
  });
  if (inspected.status !== 'clean') return { ok: false, status: inspected.status };
  if (!probeLocalStorageWritable()) return { ok: false, status: 'coordination_unavailable' };
  const snapshotRevBefore = getSharedMediaCommittedRevision(generationKey);
  const value = await fn({ snapshotRevBefore });
  return { ok: true, value };
}

registerBootResetHookForTests(() => {
  for (const timer of activeCleanupTimers) clearTimeout(timer);
  activeCleanupTimers.clear();
  upgradeUnblockedWaiters.clear();
  activeLocalPendingScopes.clear();
  localPendingEntries.clear();
  localUnpublishedScopes.clear();
  unconfirmedDurableScopes.clear();
  observedRemotePending.clear();
  observedRemoteCommitted.clear();
  observedRemoteRevision = 0;
  uncoordinatedPendingGenerationKey = null;
  pendingCleanupCount = 0;
  mediaSyncEpoch += 1;
  idbMarkerOpChain = Promise.resolve();
  cacheMarkerOpChain = Promise.resolve();
  stopLocalLivenessResources();
  detachBeforeUnloadGuard();
  closeSyncChannel();
  if (mediaSyncIdbHandle) {
    try {
      mediaSyncIdbHandle.close();
    } catch {
      // ignore close errors
    }
    mediaSyncIdbHandle = null;
  }
  mediaSyncIdbPromise = null;
  mediaSyncIdbFactoryRef = null;
  mediaSyncIdbSupported = null;
  mediaSyncIdbOpenFailed = false;
  mediaSyncIdbUpgradeBlocked = false;
  mediaSyncCacheHandle = null;
  mediaSyncCachePromise = null;
  mediaSyncCacheFactoryRef = null;
});
