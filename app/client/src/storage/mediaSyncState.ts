import { registerBootResetHookForTests } from './bootstrap';
import { getCurrentTabId } from './restoreJournal';

export const MEDIA_SYNC_STATE_LS_KEY = 'scholaros_media_sync_state_v1';
export const MEDIA_ACTIVE_WRITER_LOCK_NAME = 'scholaros_media_active_writer_shared_lock';
export const MEDIA_SYNC_CHANNEL_NAME = 'scholaros_media_sync_channel_v1';

export const MEDIA_SYNC_IDB_NAME = 'scholaros_media_sync_db';
export const MEDIA_SYNC_IDB_VERSION = 1;
export const MEDIA_SYNC_IDB_STORE = 'pending_markers';

const MEDIA_SYNC_PROBE_LS_KEY = 'scholaros_media_sync_probe_v1';
const WRITER_LOCK_PREFIX = 'scholaros_media_writer_alive_';
const WRITER_HEARTBEAT_INTERVAL_MS = 800;
const WRITER_LOCK_ACQUIRE_GRACE_MS = 350;
const NO_LOCKS_HEARTBEAT_TTL_MS = 4000;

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
  | 'coordination_unavailable';

type MediaSyncChannelMessage =
  | {
      type: 'media-pending';
      entry: SharedMediaPendingEntry;
      lsPublished: boolean;
    }
  | {
      type: 'media-committed';
      tabId: string;
      scope: MediaSyncScope;
      generationKey: string;
      seq: number;
    }
  | {
      type: 'media-cleared';
      tabId: string;
      scopes: MediaSyncScope[];
    }
  | {
      type: 'media-generation-reset';
      tabId: string;
      generationKey: string;
    }
  | {
      type: 'media-sync-query';
      fromTabId: string;
    };

const activeLocalPendingScopes = new Set<MediaSyncScope>();
const localPendingEntries = new Map<MediaSyncScope, SharedMediaPendingEntry>();
const localUnpublishedScopes = new Set<MediaSyncScope>();
const observedRemotePending = new Map<string, SharedMediaPendingEntry>();

let observedRemoteRevision = 0;
let uncoordinatedPendingGenerationKey: string | null = null;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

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
let idbMarkerOpChain: Promise<void> = Promise.resolve();
let pendingIdbCleanupCount = 0;
let mediaSyncEpoch = 1;

function emptyState(): SharedMediaSyncState {
  return { generationKey: '', committedRevision: 0, pending: {} };
}

function flushSharedLockWaiters(): void {
  if (sharedLockWaiters.length === 0) return;
  const waiters = sharedLockWaiters;
  sharedLockWaiters = [];
  for (const resolve of waiters) {
    resolve();
  }
}

function isValidPendingEntry(v: unknown): v is SharedMediaPendingEntry {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const entry = v as Partial<SharedMediaPendingEntry>;
  return (
    typeof entry.tabId === 'string' &&
    entry.tabId.length > 0 &&
    (entry.scope === 'chat' || entry.scope === 'overlay') &&
    typeof entry.generationKey === 'string' &&
    entry.generationKey.length > 0 &&
    typeof entry.seq === 'number' &&
    Number.isFinite(entry.seq) &&
    typeof entry.hasMedia === 'boolean' &&
    typeof entry.startedAt === 'number' &&
    Number.isFinite(entry.startedAt) &&
    typeof entry.heartbeatAt === 'number' &&
    Number.isFinite(entry.heartbeatAt)
  );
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

function openMediaSyncIDB(): Promise<IDBDatabase | null> {
  if (!hasBrowserIndexedDB()) {
    return Promise.resolve(null);
  }
  const currentFactory = window.indexedDB;
  if (mediaSyncIdbPromise && mediaSyncIdbFactoryRef === currentFactory) {
    return mediaSyncIdbPromise;
  }
  mediaSyncIdbSupported = null;
  mediaSyncIdbOpenFailed = false;
  mediaSyncIdbFactoryRef = currentFactory;

  const opEpoch = mediaSyncEpoch;
  mediaSyncIdbPromise = new Promise((resolve) => {
    try {
      const req = currentFactory.open(MEDIA_SYNC_IDB_NAME, MEDIA_SYNC_IDB_VERSION);
      req.onupgradeneeded = () => {
        if (opEpoch !== mediaSyncEpoch) return;
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(MEDIA_SYNC_IDB_STORE)) {
            db.createObjectStore(MEDIA_SYNC_IDB_STORE);
          }
        } catch {
          // Handled by store presence check in onsuccess
        }
      };
      req.onsuccess = () => {
        if (opEpoch !== mediaSyncEpoch) {
          resolve(null);
          return;
        }
        const db = req.result;
        if (!db || !db.objectStoreNames || !db.objectStoreNames.contains(MEDIA_SYNC_IDB_STORE)) {
          // Minimal unit test mocks stub only chat_threads/overlay_threads without pending_markers
          mediaSyncIdbSupported = false;
          resolve(null);
          return;
        }
        try {
          const probeTx = db.transaction(MEDIA_SYNC_IDB_STORE, 'readonly');
          const probeStore = probeTx.objectStore(MEDIA_SYNC_IDB_STORE);
          if (!probeStore || typeof probeStore.getAll !== 'function') {
            mediaSyncIdbSupported = false;
            resolve(null);
            return;
          }
        } catch {
          mediaSyncIdbSupported = false;
          resolve(null);
          return;
        }
        mediaSyncIdbSupported = true;
        mediaSyncIdbHandle = db;
        mediaSyncIdbOpenFailed = false;
        resolve(db);
      };
      req.onerror = () => {
        mediaSyncIdbOpenFailed = true;
        resolve(null);
      };
    } catch {
      mediaSyncIdbOpenFailed = true;
      resolve(null);
    }
  });
  return mediaSyncIdbPromise;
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

async function waitForLocalIdbMarkerOps(): Promise<void> {
  await idbMarkerOpChain.catch(() => undefined);
}

async function putPendingEntryToIDB(
  key: string,
  entry: SharedMediaPendingEntry
): Promise<boolean> {
  const db = await openMediaSyncIDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_SYNC_IDB_STORE, 'readwrite');
      const store = tx.objectStore(MEDIA_SYNC_IDB_STORE);
      store.put({ ...entry }, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function deletePendingEntryFromIDBIfStale(
  key: string,
  generationKey: string,
  maxSeq: number
): Promise<void> {
  const db = await openMediaSyncIDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_SYNC_IDB_STORE, 'readwrite');
      const store = tx.objectStore(MEDIA_SYNC_IDB_STORE);
      const getReq = store.get(key);
      getReq.onsuccess = () => {
        const existing = getReq.result;
        if (
          !existing ||
          !isValidPendingEntry(existing) ||
          (existing.generationKey === generationKey && existing.seq <= maxSeq)
        ) {
          try {
            store.delete(key);
          } catch {
            // ignore delete error inside tx
          }
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function deletePendingKeyFromIDB(key: string): Promise<void> {
  const db = await openMediaSyncIDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_SYNC_IDB_STORE, 'readwrite');
      const store = tx.objectStore(MEDIA_SYNC_IDB_STORE);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function clearAllPendingEntriesInIDB(): Promise<void> {
  const db = await openMediaSyncIDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_SYNC_IDB_STORE, 'readwrite');
      const store = tx.objectStore(MEDIA_SYNC_IDB_STORE);
      if (typeof store.clear !== 'function') {
        resolve();
        return;
      }
      store.clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function readAllPendingEntriesFromIDBStrict(): Promise<{
  ok: boolean;
  supported: boolean;
  entries: Array<{ key: string; entry: SharedMediaPendingEntry }>;
}> {
  if (!hasBrowserIndexedDB()) {
    return { ok: true, supported: false, entries: [] };
  }
  const db = await openMediaSyncIDB();
  if (!db) {
    if (
      mediaSyncIdbSupported === false &&
      mediaSyncIdbFactoryRef === window.indexedDB &&
      !mediaSyncIdbOpenFailed
    ) {
      return { ok: true, supported: false, entries: [] };
    }
    return { ok: false, supported: true, entries: [] };
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_SYNC_IDB_STORE, 'readonly');
      const store = tx.objectStore(MEDIA_SYNC_IDB_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const rawList = req.result;
        if (!Array.isArray(rawList)) {
          resolve({ ok: false, supported: true, entries: [] });
          return;
        }
        const entries: Array<{ key: string; entry: SharedMediaPendingEntry }> = [];
        for (const item of rawList) {
          if (!isValidPendingEntry(item)) {
            resolve({ ok: false, supported: true, entries: [] });
            return;
          }
          entries.push({
            key: `${item.tabId}:${item.scope}`,
            entry: {
              tabId: item.tabId,
              scope: item.scope,
              generationKey: item.generationKey,
              seq: item.seq,
              hasMedia: item.hasMedia,
              startedAt: item.startedAt,
              heartbeatAt: item.heartbeatAt,
            },
          });
        }
        resolve({ ok: true, supported: true, entries });
      };
      req.onerror = () => resolve({ ok: false, supported: true, entries: [] });
      tx.onabort = () => resolve({ ok: false, supported: true, entries: [] });
    } catch {
      resolve({ ok: false, supported: true, entries: [] });
    }
  });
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
    if (raw === null) {
      return { ok: true, state: emptyState(), exists: false };
    }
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
        if (isValidPendingEntry(v)) {
          pending[k] = {
            tabId: v.tabId,
            scope: v.scope,
            generationKey: v.generationKey,
            seq: v.seq,
            hasMedia: v.hasMedia,
            startedAt: v.startedAt,
            heartbeatAt: v.heartbeatAt,
          };
        } else {
          return { ok: false, state: emptyState(), exists: true };
        }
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
    const readBack = window.localStorage.getItem(MEDIA_SYNC_STATE_LS_KEY);
    return readBack === serialized;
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

function handleChannelMessage(ev: MessageEvent): void {
  const data = ev.data as MediaSyncChannelMessage | null | undefined;
  if (!data || typeof data !== 'object') return;
  const myTabId = getCurrentTabId();

  if (data.type === 'media-pending') {
    const entry = data.entry;
    if (!isValidPendingEntry(entry) || entry.tabId === myTabId) return;
    const key = `${entry.tabId}:${entry.scope}`;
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

    if (!data.lsPublished && canUseMediaSyncIDB()) {
      void enqueueIdbMarkerOp(async () => {
        const current = observedRemotePending.get(key);
        if (
          !current ||
          current.generationKey !== merged.generationKey ||
          current.seq !== merged.seq
        ) {
          return;
        }
        await putPendingEntryToIDB(key, merged);
      });
    }
    return;
  }

  if (data.type === 'media-committed') {
    if (data.tabId === myTabId) return;
    const key = `${data.tabId}:${data.scope}`;
    const existing = observedRemotePending.get(key);
    if (
      existing &&
      existing.generationKey === data.generationKey &&
      existing.seq <= data.seq
    ) {
      observedRemotePending.delete(key);
    }
    observedRemoteRevision += 1;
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
      if (entry.generationKey !== data.generationKey) {
        observedRemotePending.delete(key);
      }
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
  if (typeof window === 'undefined' || typeof BroadcastChannel !== 'function') {
    return null;
  }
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
    // Ignore close errors during teardown
  }
  syncChannel = null;
}

function postSyncMessage(message: MediaSyncChannelMessage): void {
  const ch = ensureSyncChannel();
  if (!ch) return;
  try {
    ch.postMessage(message);
  } catch {
    // Ignore closed/restricted channel errors
  }
}

/**
 * Initializes cross-tab media sync coordination (BroadcastChannel mirror + dedicated IDB marker store)
 * and requests active pending-media snapshots from already open tabs.
 */
export function initMediaSyncCoordination(): void {
  if (typeof window === 'undefined') return;
  const ch = ensureSyncChannel();
  void openMediaSyncIDB();
  if (!ch) return;
  postSyncMessage({
    type: 'media-sync-query',
    fromTabId: getCurrentTabId(),
  });
}

function mergeLocalEntriesIntoState(
  state: SharedMediaSyncState,
  now: number
): boolean {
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
      startedAt: prevSameGen
        ? Math.min(prevSameGen.startedAt, localEntry.startedAt)
        : localEntry.startedAt,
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
          (activeLocalPendingScopes.size === 0 && pendingIdbCleanupCount === 0)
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
        if (sharedLockPromise === p) {
          sharedLockPromise = null;
        }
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
          (activeLocalPendingScopes.size === 0 && pendingIdbCleanupCount === 0)
        ) {
          if (holdId === livenessLockHoldSeq) {
            livenessLockAcquiring = false;
          }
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
        if (livenessLockPromise === p) {
          livenessLockPromise = null;
        }
      });
    livenessLockPromise = p;
  }

  if (heartbeatTimer === null) {
    const timer = setInterval(() => {
      if (activeLocalPendingScopes.size === 0) {
        if (pendingIdbCleanupCount === 0) {
          stopLocalLivenessResources();
        }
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
          uncoordinatedPendingGenerationKey = null;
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

/**
 * Waits until the origin-wide shared active-writer Web Lock is held by this tab (or reports
 * failure when Web Locks rejected acquisition). Safe no-op when Web Locks are unavailable
 * or when no local pending scopes remain.
 */
export async function waitForLocalMediaWriterLock(): Promise<boolean> {
  if (activeLocalPendingScopes.size === 0) {
    return true;
  }
  if (!getLockManager()) {
    return true;
  }
  if (sharedLockHeld) {
    return true;
  }
  if (sharedLockFailed) {
    return false;
  }
  if (!sharedLockAcquiring) {
    ensureLocalLivenessResources();
  }
  if (sharedLockAcquiring) {
    await new Promise<void>((resolve) => {
      sharedLockWaiters.push(resolve);
    });
  }
  return sharedLockHeld || activeLocalPendingScopes.size === 0;
}

async function waitForLocalMediaLocksReleased(): Promise<void> {
  if (activeLocalPendingScopes.size > 0 || pendingIdbCleanupCount > 0) return;
  const pending: Promise<void>[] = [];
  if (sharedLockPromise) pending.push(sharedLockPromise);
  if (livenessLockPromise) pending.push(livenessLockPromise);
  if (pending.length > 0) {
    await Promise.allSettled(pending);
  }
}

/**
 * Synchronously records an uncommitted chat/overlay write in shared localStorage (with read-back
 * verification), durably mirrors it into the dedicated `scholaros_media_sync_db` IndexedDB store,
 * broadcasts it over BroadcastChannel, and holds both an origin-wide shared active writer Web Lock
 * and a per-tab exclusive liveness Web Lock so full export NEVER fails open across reloads or new
 * tabs even when localStorage hits QuotaExceededError.
 */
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
  } else {
    localUnpublishedScopes.add(params.scope);
  }

  if (canUseMediaSyncIDB()) {
    void enqueueIdbMarkerOp(async () => {
      const current = localPendingEntries.get(params.scope);
      if (!current || current.generationKey !== entry.generationKey || current.seq !== entry.seq) {
        return;
      }
      await putPendingEntryToIDB(key, entry);
    });
  }

  ensureLocalLivenessResources();
  postSyncMessage({
    type: 'media-pending',
    entry,
    lsPublished,
  });

  const hasWebLocks = Boolean(getLockManager());
  const coordinated = lsPublished || hasWebLocks;
  if (!coordinated) {
    uncoordinatedPendingGenerationKey = params.generationKey;
  } else if (lsPublished && uncoordinatedPendingGenerationKey === params.generationKey) {
    uncoordinatedPendingGenerationKey = null;
  }

  return {
    lsPublished,
    hasWebLocks,
    hasBroadcastChannel: Boolean(ch),
    coordinated,
  };
}

/**
 * Marks a queued write durably committed ONLY after IndexedDB confirms tx.oncomplete.
 * Deletes durable pending markers before releasing Web Locks so observers never see a false crash.
 */
export function markSharedMediaCommitted(params: {
  scope: MediaSyncScope;
  generationKey: string;
  seq: number;
}): void {
  if (typeof window === 'undefined') return;
  ensureSyncChannel();
  const tabId = getCurrentTabId();
  const key = `${tabId}:${params.scope}`;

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
      !existing ||
      (existing.generationKey === params.generationKey && existing.seq <= params.seq);
    if (existing && clearedInLs) {
      delete state.pending[key];
    }
    lsCleared = writeStateVerified(state) && clearedInLs;
  }

  const localExisting = localPendingEntries.get(params.scope);
  const clearedCurrent =
    !localExisting ||
    (localExisting.generationKey === params.generationKey && localExisting.seq <= params.seq);

  if (clearedCurrent) {
    localPendingEntries.delete(params.scope);
    localUnpublishedScopes.delete(params.scope);
    activeLocalPendingScopes.delete(params.scope);

    if (canUseMediaSyncIDB()) {
      pendingIdbCleanupCount += 1;
      void enqueueIdbMarkerOp(() =>
        deletePendingEntryFromIDBIfStale(key, params.generationKey, params.seq)
      ).finally(() => {
        pendingIdbCleanupCount = Math.max(0, pendingIdbCleanupCount - 1);
        if (activeLocalPendingScopes.size === 0 && pendingIdbCleanupCount === 0) {
          uncoordinatedPendingGenerationKey = null;
          stopLocalLivenessResources();
        }
        postSyncMessage({
          type: 'media-committed',
          tabId,
          scope: params.scope,
          generationKey: params.generationKey,
          seq: params.seq,
        });
      });
      return;
    }

    if (activeLocalPendingScopes.size === 0 && pendingIdbCleanupCount === 0) {
      uncoordinatedPendingGenerationKey = null;
      stopLocalLivenessResources();
    }
  } else if (lsCleared) {
    localUnpublishedScopes.delete(params.scope);
  }

  postSyncMessage({
    type: 'media-committed',
    tabId,
    scope: params.scope,
    generationKey: params.generationKey,
    seq: params.seq,
  });
}

/**
 * Clears this tab's local pending marker (e.g. when discarding obsolete writes after generation switch).
 */
export function clearLocalSharedMediaPending(scope?: MediaSyncScope): void {
  const tabId = getCurrentTabId();
  const scopesToClear: MediaSyncScope[] = scope ? [scope] : ['chat', 'overlay'];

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
      if (changed) {
        writeStateVerified(state);
      }
    }
  }

  for (const s of scopesToClear) {
    localPendingEntries.delete(s);
    localUnpublishedScopes.delete(s);
    activeLocalPendingScopes.delete(s);
  }

  if (canUseMediaSyncIDB()) {
    pendingIdbCleanupCount += 1;
    const keysToDelete = scopesToClear.map((s) => `${tabId}:${s}`);
    void enqueueIdbMarkerOp(async () => {
      for (const k of keysToDelete) {
        await deletePendingKeyFromIDB(k);
      }
    }).finally(() => {
      pendingIdbCleanupCount = Math.max(0, pendingIdbCleanupCount - 1);
      if (activeLocalPendingScopes.size === 0 && pendingIdbCleanupCount === 0) {
        uncoordinatedPendingGenerationKey = null;
        stopLocalLivenessResources();
      }
    });
  } else if (activeLocalPendingScopes.size === 0 && pendingIdbCleanupCount === 0) {
    uncoordinatedPendingGenerationKey = null;
    stopLocalLivenessResources();
  }

  postSyncMessage({
    type: 'media-cleared',
    tabId,
    scopes: scopesToClear,
  });
}

/**
 * Resets cross-tab pending markers after an authoritative generation switch (e.g. G1 -> G2 restore).
 */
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
  activeLocalPendingScopes.clear();
  uncoordinatedPendingGenerationKey = null;
  for (const [key, entry] of observedRemotePending.entries()) {
    if (entry.generationKey !== nextGenerationKey) {
      observedRemotePending.delete(key);
    }
  }
  observedRemoteRevision += 1;
  stopLocalLivenessResources();

  if (canUseMediaSyncIDB()) {
    void enqueueIdbMarkerOp(() => clearAllPendingEntriesInIDB());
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

/**
 * Inspects shared cross-tab pending media markers across localStorage, the dedicated
 * `scholaros_media_sync_db` IndexedDB store, BroadcastChannel memory mirror, and the
 * origin-wide active-writer Web Lock for the active generation before exporting a full backup.
 * Fails closed whenever coordination state cannot be reliably verified (corrupt marker,
 * malformed `hasMedia`, localStorage quota without Web Locks, live pending writer, or crashed
 * writer with unresolved media).
 */
export async function inspectSharedMediaPendingForExport(
  generationKey: string,
  options?: { skipOriginLockProbe?: boolean }
): Promise<{
  status: SharedMediaInspectionStatus;
  pendingEntries: SharedMediaPendingEntry[];
}> {
  if (typeof window === 'undefined') {
    return { status: 'clean', pendingEntries: [] };
  }
  ensureSyncChannel();

  if (activeLocalPendingScopes.size > 0) {
    return {
      status: 'live_pending',
      pendingEntries: Array.from(localPendingEntries.values()),
    };
  }

  await waitForLocalIdbMarkerOps();
  await waitForLocalMediaLocksReleased();
  if (activeLocalPendingScopes.size > 0) {
    return {
      status: 'live_pending',
      pendingEntries: Array.from(localPendingEntries.values()),
    };
  }

  if (uncoordinatedPendingGenerationKey === generationKey) {
    return { status: 'coordination_unavailable', pendingEntries: [] };
  }

  const readRes = readStateStrict();
  if (!readRes.ok) {
    return { status: 'coordination_unavailable', pendingEntries: [] };
  }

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
        return { status: 'live_pending', pendingEntries: [] };
      }
      if (originProbe === 'error') {
        return { status: 'coordination_unavailable', pendingEntries: [] };
      }
    } else if (!probeLocalStorageWritable()) {
      return { status: 'coordination_unavailable', pendingEntries: [] };
    }
  }

  const idbRes = await readAllPendingEntriesFromIDBStrict();
  if (!idbRes.ok) {
    return { status: 'coordination_unavailable', pendingEntries: [] };
  }

  const idbKeySet = new Set<string>();
  const mergedByKey = new Map<string, SharedMediaPendingEntry>();
  for (const [k, entry] of Object.entries(readRes.state.pending)) {
    if (entry.generationKey === generationKey) {
      mergePendingEntry(mergedByKey, k, entry);
    }
  }
  for (const { key, entry } of idbRes.entries) {
    idbKeySet.add(key);
    if (entry.generationKey === generationKey) {
      mergePendingEntry(mergedByKey, key, entry);
    }
  }
  for (const [k, entry] of observedRemotePending.entries()) {
    if (entry.generationKey === generationKey) {
      mergePendingEntry(mergedByKey, k, entry);
    }
  }

  if (mergedByKey.size === 0) {
    return { status: 'clean', pendingEntries: [] };
  }

  const myTabId = getCurrentTabId();
  let hasLive = false;
  let hasCrashed = false;
  let stateChanged = false;
  const surviving: SharedMediaPendingEntry[] = [];
  const idbDeletes: string[] = [];

  for (const [key, entry] of mergedByKey.entries()) {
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
        return {
          status: 'coordination_unavailable',
          pendingEntries: Array.from(mergedByKey.values()),
        };
      }
      if (lockProbe === 'held') {
        hasLive = true;
      } else if (Date.now() - entry.startedAt < WRITER_LOCK_ACQUIRE_GRACE_MS) {
        hasLive = true;
      } else {
        isDead = true;
      }
    } else {
      if (Date.now() - entry.heartbeatAt <= NO_LOCKS_HEARTBEAT_TTL_MS) {
        hasLive = true;
      } else {
        isDead = true;
      }
    }

    if (isDead) {
      if (entry.hasMedia) {
        // NEVER silently clear an unresolved media write from a crashed/closed tab
        hasCrashed = true;
        surviving.push(entry);
        if (!(key in readRes.state.pending)) {
          readRes.state.generationKey = generationKey;
          readRes.state.pending[key] = { ...entry };
          stateChanged = true;
        }
        if (idbRes.supported && !idbKeySet.has(key)) {
          void enqueueIdbMarkerOp(async () => {
            await putPendingEntryToIDB(key, entry);
          });
        }
      } else {
        // Dead tab non-media write (e.g. starter thread interrupted by routine reload)
        observedRemotePending.delete(key);
        if (key in readRes.state.pending) {
          delete readRes.state.pending[key];
          stateChanged = true;
        }
        if (idbRes.supported && idbKeySet.has(key)) {
          idbDeletes.push(key);
        }
      }
    } else {
      surviving.push(entry);
    }
  }

  if (idbDeletes.length > 0) {
    await enqueueIdbMarkerOp(async () => {
      for (const k of idbDeletes) {
        await deletePendingKeyFromIDB(k);
      }
    });
  }

  if (stateChanged) {
    writeStateVerified(readRes.state);
  }

  if (hasLive) {
    return { status: 'live_pending', pendingEntries: surviving };
  }
  return {
    status: hasCrashed ? 'crashed_pending' : 'clean',
    pendingEntries: surviving,
  };
}

/**
 * Runs a full backup snapshot read under the origin-wide exclusive media barrier lock so no
 * concurrent tab can begin an uncommitted media write mid-export, even when localStorage is full.
 * Errors thrown inside `fn` propagate normally; only lock-acquisition failures return
 * `coordination_unavailable`.
 */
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

  if (activeLocalPendingScopes.size > 0) {
    return { ok: false, status: 'live_pending' };
  }
  await waitForLocalIdbMarkerOps();
  await waitForLocalMediaLocksReleased();
  if (activeLocalPendingScopes.size > 0) {
    return { ok: false, status: 'live_pending' };
  }

  const lockManager = getLockManager();
  if (lockManager) {
    let fnStarted = false;
    try {
      return await lockManager.request(
        MEDIA_ACTIVE_WRITER_LOCK_NAME,
        { mode: 'exclusive', ifAvailable: true },
        async (lock) => {
          if (!lock) {
            return { ok: false as const, status: 'live_pending' as const };
          }
          const inspected = await inspectSharedMediaPendingForExport(generationKey, {
            skipOriginLockProbe: true,
          });
          if (inspected.status !== 'clean') {
            return { ok: false as const, status: inspected.status };
          }
          const snapshotRevBefore = getSharedMediaCommittedRevision(generationKey);
          fnStarted = true;
          const value = await fn({ snapshotRevBefore });
          return { ok: true as const, value };
        }
      );
    } catch (err) {
      if (fnStarted) {
        throw err;
      }
      return { ok: false, status: 'coordination_unavailable' };
    }
  }

  const inspected = await inspectSharedMediaPendingForExport(generationKey, {
    skipOriginLockProbe: true,
  });
  if (inspected.status !== 'clean') {
    return { ok: false, status: inspected.status };
  }
  if (!probeLocalStorageWritable()) {
    return { ok: false, status: 'coordination_unavailable' };
  }
  const snapshotRevBefore = getSharedMediaCommittedRevision(generationKey);
  const value = await fn({ snapshotRevBefore });
  return { ok: true, value };
}

registerBootResetHookForTests(() => {
  activeLocalPendingScopes.clear();
  localPendingEntries.clear();
  localUnpublishedScopes.clear();
  observedRemotePending.clear();
  observedRemoteRevision = 0;
  uncoordinatedPendingGenerationKey = null;
  pendingIdbCleanupCount = 0;
  mediaSyncEpoch += 1;
  idbMarkerOpChain = Promise.resolve();
  stopLocalLivenessResources();
  closeSyncChannel();
  if (mediaSyncIdbHandle) {
    try {
      mediaSyncIdbHandle.close();
    } catch {
      // ignore close errors during test teardown
    }
    mediaSyncIdbHandle = null;
  }
  mediaSyncIdbPromise = null;
  mediaSyncIdbFactoryRef = null;
  mediaSyncIdbSupported = null;
  mediaSyncIdbOpenFailed = false;
});
