import { registerBootResetHookForTests } from './bootstrap';
import { getCurrentTabId } from './restoreJournal';

export const MEDIA_SYNC_STATE_LS_KEY = 'scholaros_media_sync_state_v1';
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

const activeLocalPendingScopes = new Set<MediaSyncScope>();
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let livenessLockHeld = false;
let livenessLockAcquiring = false;
let releaseLivenessLock: (() => void) | null = null;

function readState(): SharedMediaSyncState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { generationKey: '', committedRevision: 0, pending: {} };
  }
  try {
    const raw = window.localStorage.getItem(MEDIA_SYNC_STATE_LS_KEY);
    if (!raw) {
      return { generationKey: '', committedRevision: 0, pending: {} };
    }
    const parsed = JSON.parse(raw) as Partial<SharedMediaSyncState>;
    const pending: Record<string, SharedMediaPendingEntry> = {};
    if (parsed.pending && typeof parsed.pending === 'object' && !Array.isArray(parsed.pending)) {
      for (const [k, v] of Object.entries(parsed.pending)) {
        if (
          v &&
          typeof v.tabId === 'string' &&
          (v.scope === 'chat' || v.scope === 'overlay') &&
          typeof v.generationKey === 'string' &&
          typeof v.seq === 'number' &&
          typeof v.startedAt === 'number' &&
          typeof v.heartbeatAt === 'number'
        ) {
          pending[k] = {
            tabId: v.tabId,
            scope: v.scope,
            generationKey: v.generationKey,
            seq: v.seq,
            hasMedia: Boolean(v.hasMedia),
            startedAt: v.startedAt,
            heartbeatAt: v.heartbeatAt,
          };
        }
      }
    }
    return {
      generationKey: typeof parsed.generationKey === 'string' ? parsed.generationKey : '',
      committedRevision:
        typeof parsed.committedRevision === 'number' && Number.isFinite(parsed.committedRevision)
          ? parsed.committedRevision
          : 0,
      pending,
    };
  } catch {
    return { generationKey: '', committedRevision: 0, pending: {} };
  }
}

function writeState(state: SharedMediaSyncState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(MEDIA_SYNC_STATE_LS_KEY, JSON.stringify(state));
  } catch {
    // Ignore localStorage quota restrictions; local queue still protects the writing tab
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

function ensureLocalLivenessResources(): void {
  const lockManager = getLockManager();
  const tabId = getCurrentTabId();

  if (lockManager && !livenessLockHeld && !livenessLockAcquiring) {
    livenessLockAcquiring = true;
    void lockManager
      .request(`${WRITER_LOCK_PREFIX}${tabId}`, { mode: 'exclusive' }, async () => {
        livenessLockAcquiring = false;
        if (activeLocalPendingScopes.size === 0) {
          return;
        }
        livenessLockHeld = true;
        await new Promise<void>((resolve) => {
          releaseLivenessLock = resolve;
        });
        livenessLockHeld = false;
        releaseLivenessLock = null;
      })
      .catch(() => {
        livenessLockAcquiring = false;
        livenessLockHeld = false;
        releaseLivenessLock = null;
      });
  }

  if (heartbeatTimer === null) {
    const timer = setInterval(() => {
      if (activeLocalPendingScopes.size === 0) {
        stopLocalLivenessResources();
        return;
      }
      const state = readState();
      const now = Date.now();
      let changed = false;
      for (const scope of activeLocalPendingScopes) {
        const key = `${tabId}:${scope}`;
        const existing = state.pending[key];
        if (existing) {
          existing.heartbeatAt = now;
          changed = true;
        }
      }
      if (changed) {
        writeState(state);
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
  if (releaseLivenessLock) {
    const release = releaseLivenessLock;
    releaseLivenessLock = null;
    livenessLockHeld = false;
    release();
  }
}

/**
 * Synchronously records an uncommitted chat/overlay write in shared localStorage BEFORE
 * compacted records are written, and holds a per-tab writer liveness Web Lock + heartbeat
 * so other tabs can distinguish live writers from crashed writers during full backup export.
 */
export function announceSharedMediaPending(params: {
  scope: MediaSyncScope;
  generationKey: string;
  seq: number;
  hasMedia: boolean;
}): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const tabId = getCurrentTabId();
  const now = Date.now();
  const state = readState();

  if (state.generationKey && state.generationKey !== params.generationKey) {
    // Drop obsolete pending entries from superseded generations while keeping monotonic revision
    for (const [key, entry] of Object.entries(state.pending)) {
      if (entry.generationKey !== params.generationKey) {
        delete state.pending[key];
      }
    }
  }
  const key = `${tabId}:${params.scope}`;
  const prevSameGen =
    state.pending[key] && state.pending[key].generationKey === params.generationKey
      ? state.pending[key]
      : null;

  state.generationKey = params.generationKey;
  state.pending[key] = {
    tabId,
    scope: params.scope,
    generationKey: params.generationKey,
    seq: params.seq,
    hasMedia: Boolean(params.hasMedia || prevSameGen?.hasMedia),
    startedAt: now,
    heartbeatAt: now,
  };
  writeState(state);

  activeLocalPendingScopes.add(params.scope);
  ensureLocalLivenessResources();
}

/**
 * Marks a queued write durably committed ONLY after IndexedDB confirms tx.oncomplete.
 * Clears this tab's pending marker when no newer sequence supersedes it and bumps committedRevision.
 */
export function markSharedMediaCommitted(params: {
  scope: MediaSyncScope;
  generationKey: string;
  seq: number;
}): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const tabId = getCurrentTabId();
  const key = `${tabId}:${params.scope}`;
  const state = readState();

  if (!state.generationKey || state.generationKey === params.generationKey) {
    state.generationKey = params.generationKey;
  }
  state.committedRevision += 1;

  const existing = state.pending[key];
  const clearedCurrent =
    !existing ||
    (existing.generationKey === params.generationKey && existing.seq <= params.seq);
  if (existing && clearedCurrent) {
    delete state.pending[key];
  }
  writeState(state);

  if (clearedCurrent) {
    activeLocalPendingScopes.delete(params.scope);
    if (activeLocalPendingScopes.size === 0) {
      stopLocalLivenessResources();
    }
  }
}

/**
 * Clears this tab's local pending marker (e.g. when discarding obsolete writes after generation switch).
 */
export function clearLocalSharedMediaPending(scope?: MediaSyncScope): void {
  const tabId = getCurrentTabId();
  const scopesToClear: MediaSyncScope[] = scope ? [scope] : ['chat', 'overlay'];

  if (typeof window !== 'undefined' && window.localStorage) {
    const state = readState();
    let changed = false;
    for (const s of scopesToClear) {
      const key = `${tabId}:${s}`;
      if (key in state.pending) {
        delete state.pending[key];
        changed = true;
      }
    }
    if (changed) {
      writeState(state);
    }
  }

  for (const s of scopesToClear) {
    activeLocalPendingScopes.delete(s);
  }
  if (activeLocalPendingScopes.size === 0) {
    stopLocalLivenessResources();
  }
}

/**
 * Resets cross-tab pending markers after an authoritative generation switch (e.g. G1 -> G2 restore).
 */
export function resetSharedMediaSyncStateForGeneration(nextGenerationKey: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const state = readState();
  state.generationKey = nextGenerationKey;
  state.committedRevision += 1;
  state.pending = {};
  writeState(state);

  activeLocalPendingScopes.clear();
  stopLocalLivenessResources();
}

export function getSharedMediaCommittedRevision(generationKey: string): string {
  const state = readState();
  const key = state.generationKey || generationKey;
  return `${key}:${state.committedRevision}`;
}

/**
 * Inspects shared cross-tab pending media markers for the active generation before exporting
 * a full backup. Distinguishes live writers (still retrying) from crashed/closed writers
 * (unresolved markers whose liveness lock is gone) so full export NEVER silently omits media.
 */
export async function inspectSharedMediaPendingForExport(generationKey: string): Promise<{
  status: 'clean' | 'live_pending' | 'crashed_pending';
  pendingEntries: SharedMediaPendingEntry[];
}> {
  const state = readState();
  const matching = Object.values(state.pending).filter(
    (entry) => entry.generationKey === generationKey
  );
  if (matching.length === 0) {
    return { status: 'clean', pendingEntries: [] };
  }

  const myTabId = getCurrentTabId();
  const lockManager = getLockManager();
  let hasLive = false;
  let hasCrashed = false;
  let prunedStaleNonMedia = false;

  for (const entry of matching) {
    if (entry.tabId === myTabId) {
      hasLive = true;
      continue;
    }

    let isDead = false;
    if (lockManager) {
      const lockAvailable = await lockManager
        .request(
          `${WRITER_LOCK_PREFIX}${entry.tabId}`,
          { mode: 'exclusive', ifAvailable: true },
          async (lock) => lock !== null
        )
        .catch(() => false);

      if (!lockAvailable) {
        // Exclusive liveness lock is actively held by the other writer tab
        hasLive = true;
      } else if (Date.now() - entry.startedAt < WRITER_LOCK_ACQUIRE_GRACE_MS) {
        // Brief window right after synchronous localStorage announce while tab acquires its lock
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
      } else {
        // A dead tab's non-media write (e.g. starter thread interrupted by routine reload)
        // cannot lose heavy attachments compacted out of localStorage; prune safely.
        delete state.pending[`${entry.tabId}:${entry.scope}`];
        prunedStaleNonMedia = true;
      }
    }
  }

  if (prunedStaleNonMedia) {
    writeState(state);
  }

  if (hasLive) {
    return { status: 'live_pending', pendingEntries: matching.filter((e) => `${e.tabId}:${e.scope}` in state.pending) };
  }
  return {
    status: hasCrashed ? 'crashed_pending' : 'clean',
    pendingEntries: matching.filter((e) => `${e.tabId}:${e.scope}` in state.pending),
  };
}

registerBootResetHookForTests(() => {
  activeLocalPendingScopes.clear();
  stopLocalLivenessResources();
});
