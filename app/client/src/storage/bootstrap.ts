import {
  BootState,
  CoreDomainStoreName,
  GenerationMeta,
  QuarantineRecord,
  STORAGE_SCHEMA_VERSION,
  StorageDriver,
} from './contracts';
import { IndexedDbStorageDriver, MemoryStorageDriver } from './drivers';
import {
  PENDING_RESTORE_JOURNAL_KEY,
  RESTORE_LEASE_LS_KEY,
  RESTORE_LEASE_TTL_MS,
  getCurrentTabId,
  hasActiveExternalRestoreLease,
  recoverPendingRestoreIfNeeded,
  withBootRecoveryExclusiveLock,
  type PendingRestoreJournal,
} from './restoreJournal';

export const ACTIVE_GENERATION_LS_KEY = 'scholaros_active_generation_v1';
export const BOOT_STATE_CHANGED_EVENT = 'scholaros:boot-state-changed';
export const EXTERNAL_RESTORE_STATE_EVENT = 'scholaros:external-restore-state';

let activeDriver: StorageDriver | null = null;
let bootState: BootState = typeof window === 'undefined' ? 'ready' : 'cold';
let activeGeneration = 'G0';
let activeRevision = 0;
let hydratedGeneration = 'G0';
let hydratedRevision = 0;
let staleGenerationFenced = false;
let restoreInProgress = false;
let externalRestoreActive = false;
let externalRestoreSignaledAt = 0;
let migrationInProgress = false;
let broadcast: BroadcastChannel | null = null;
let crossTabListenersBound = false;
let lastBootError: string | null = null;
let usingInjectedTestDriver = false;
let bootInFlight: Promise<BootInitResult> | null = null;

export interface BootInitResult {
  status: BootState;
  activeGeneration: string;
  activeRevision: number;
  error?: string;
}

const bootStateListeners = new Set<(state: BootInitResult) => void>();

function emitBootStateChange(): void {
  const snapshot: BootInitResult = {
    status: bootState,
    activeGeneration,
    activeRevision,
    ...(lastBootError ? { error: lastBootError } : {}),
  };
  for (const listener of bootStateListeners) {
    try {
      listener(snapshot);
    } catch {
      // Isolate listener exceptions
    }
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent(BOOT_STATE_CHANGED_EVENT, { detail: snapshot }));
    } catch {
      // Ignore event dispatch restrictions
    }
  }
}

export function subscribeBootState(listener: (state: BootInitResult) => void): () => void {
  bootStateListeners.add(listener);
  return () => {
    bootStateListeners.delete(listener);
  };
}

function createDriver(): StorageDriver {
  if (typeof window !== 'undefined' && 'indexedDB' in window && window.indexedDB) {
    return new IndexedDbStorageDriver();
  }
  return new MemoryStorageDriver();
}

export function getActiveDriver(): StorageDriver {
  if (!activeDriver) {
    activeDriver = createDriver();
  }
  return activeDriver;
}

export function setActiveDriverForTests(driver: StorageDriver | null): void {
  activeDriver = driver;
  usingInjectedTestDriver = driver !== null;
}

export function isInjectedTestDriver(): boolean {
  return usingInjectedTestDriver;
}

export function getBootState(): BootState {
  return bootState;
}

export function getGenerationState(): { activeGeneration: string; activeRevision: number } {
  return { activeGeneration, activeRevision };
}

export function getHydratedGenerationState(): {
  hydratedGeneration: string;
  hydratedRevision: number;
} {
  return { hydratedGeneration, hydratedRevision };
}

export function isStaleGenerationFenced(): boolean {
  return staleGenerationFenced;
}

export function syncGenerationState(meta: GenerationMeta): void {
  activeGeneration = meta.activeGeneration;
  activeRevision = meta.revision;
  if (
    hydratedGeneration !== 'G0' &&
    (meta.activeGeneration !== hydratedGeneration || meta.revision !== hydratedRevision)
  ) {
    staleGenerationFenced = true;
  }
}

export function markGenerationHydrated(gen: string, rev: number): void {
  if (gen === activeGeneration && rev === activeRevision) {
    hydratedGeneration = gen;
    hydratedRevision = rev;
    staleGenerationFenced = false;
  }
}

function writeActiveGenerationMarker(meta: {
  activeGeneration: string;
  revision: number;
  updatedAt?: string;
}): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      ACTIVE_GENERATION_LS_KEY,
      JSON.stringify({
        activeGeneration: meta.activeGeneration,
        revision: meta.revision,
        updatedAt: meta.updatedAt || new Date().toISOString(),
      })
    );
  } catch {
    // Ignore storage write restriction
  }
}

function applyExternalGenerationNotice(nextGen: string, nextRev: number): void {
  if (!nextGen || typeof nextRev !== 'number') return;
  const currentFloor = Math.max(activeRevision, hydratedRevision);
  if (nextRev <= currentFloor) return;

  const changedFromHydrated =
    hydratedGeneration !== 'G0' &&
    (nextGen !== hydratedGeneration || nextRev !== hydratedRevision);
  activeGeneration = nextGen;
  activeRevision = nextRev;
  if (changedFromHydrated) {
    staleGenerationFenced = true;
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(
        new CustomEvent('scholaros:core-generation-changed', {
          detail: {
            type: 'GENERATION_CHANGED',
            activeGeneration: nextGen,
            revision: nextRev,
          },
        })
      );
    } catch {
      // Ignore event dispatch restrictions
    }
  }
}

export async function isCurrentGenerationAuthoritative(): Promise<boolean> {
  if (
    staleGenerationFenced ||
    restoreInProgress ||
    migrationInProgress ||
    hasActiveExternalRestoreLease(getCurrentTabId())
  ) {
    return false;
  }
  if (
    typeof window !== 'undefined' &&
    (bootState === 'recovery' || bootState === 'cold' || bootState === 'booting')
  ) {
    return false;
  }

  let liveMeta: GenerationMeta | null = null;
  try {
    const driver = getActiveDriver();
    const [pendingJournal, fetchedMeta] = await Promise.all([
      driver.get<PendingRestoreJournal>('journal', PENDING_RESTORE_JOURNAL_KEY),
      hydratedGeneration !== 'G0' ? driver.get<GenerationMeta>('meta', 'generations') : Promise.resolve(null),
    ]);
    if (pendingJournal && pendingJournal.status === 'in_progress') {
      return false;
    }
    liveMeta = fetchedMeta;
  } catch {
    return false;
  }

  if (
    liveMeta &&
    hydratedGeneration !== 'G0' &&
    (liveMeta.revision > hydratedRevision ||
      (liveMeta.revision === hydratedRevision && liveMeta.activeGeneration !== hydratedGeneration))
  ) {
    applyExternalGenerationNotice(liveMeta.activeGeneration, liveMeta.revision);
    return false;
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(ACTIVE_GENERATION_LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { activeGeneration?: string; revision?: number };
        if (typeof parsed.activeGeneration === 'string' && typeof parsed.revision === 'number') {
          if (liveMeta && parsed.revision < liveMeta.revision) {
            // Reconcile stale LS generation marker upward to authoritative IndexedDB metadata
            writeActiveGenerationMarker(liveMeta);
          } else {
            const authoritativeFloor = Math.max(
              hydratedRevision,
              activeRevision,
              liveMeta?.revision ?? 0
            );
            if (hydratedGeneration !== 'G0' && parsed.revision > authoritativeFloor) {
              applyExternalGenerationNotice(parsed.activeGeneration, parsed.revision);
              return false;
            }
          }
        }
      }
    } catch {
      // Ignore unparseable LS marker when IndexedDB metadata is authoritative
    }
  }

  return !staleGenerationFenced && !hasActiveExternalRestoreLease(getCurrentTabId());
}

export function markRecoveryRequired(reason: string): void {
  bootState = 'recovery';
  lastBootError = reason;
  staleGenerationFenced = true;
  emitBootStateChange();
}

export function canPersist(): boolean {
  if (typeof window === 'undefined') return true;
  if (
    restoreInProgress ||
    migrationInProgress ||
    staleGenerationFenced ||
    hasActiveExternalRestoreLease(getCurrentTabId())
  ) {
    return false;
  }
  if (bootState === 'ready') return true;
  if (bootState === 'degraded') {
    return usingInjectedTestDriver;
  }
  return false;
}

export function setRestoreInProgress(active: boolean): void {
  restoreInProgress = active;
}

export function isRestoreInProgress(): boolean {
  return restoreInProgress;
}

function setExternalRestoreActive(active: boolean): void {
  externalRestoreSignaledAt = active ? Date.now() : 0;
  if (externalRestoreActive === active) return;
  externalRestoreActive = active;
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(
        new CustomEvent(EXTERNAL_RESTORE_STATE_EVENT, { detail: { active } })
      );
    } catch {
      // Ignore event dispatch restrictions
    }
  }
}

export function setExternalRestoreActiveForTests(active: boolean): void {
  setExternalRestoreActive(active);
}

export function isExternalRestoreActive(): boolean {
  if (hasActiveExternalRestoreLease(getCurrentTabId())) {
    return true;
  }
  if (!externalRestoreActive) {
    return false;
  }
  return Date.now() - externalRestoreSignaledAt < RESTORE_LEASE_TTL_MS;
}

export async function reconcileExternalRestoreState(): Promise<boolean> {
  const leaseActive = hasActiveExternalRestoreLease(getCurrentTabId());
  let walActive = false;
  try {
    const pending = await getActiveDriver().get<PendingRestoreJournal>(
      'journal',
      PENDING_RESTORE_JOURNAL_KEY
    );
    walActive = Boolean(pending && pending.status === 'in_progress');
  } catch {
    walActive = true;
  }
  const stillActive = leaseActive || walActive;
  setExternalRestoreActive(stillActive);
  return stillActive;
}

export function broadcastRestoreLeaseState(active: boolean): void {
  try {
    if (broadcast) {
      broadcast.postMessage({
        type: 'RESTORE_STATE',
        active,
        ownerTabId: getCurrentTabId(),
      });
    }
  } catch {
    // Ignore BroadcastChannel unavailability
  }
}

export function getLastBootError(): string | null {
  return lastBootError;
}

export function notifyGenerationChanged(meta: GenerationMeta): void {
  activeGeneration = meta.activeGeneration;
  activeRevision = meta.revision;
  hydratedGeneration = meta.activeGeneration;
  hydratedRevision = meta.revision;
  staleGenerationFenced = false;
  writeActiveGenerationMarker(meta);
  try {
    if (broadcast) {
      broadcast.postMessage({
        type: 'GENERATION_CHANGED',
        activeGeneration: meta.activeGeneration,
        revision: meta.revision,
      });
    }
  } catch {
    // Ignore BroadcastChannel unavailability
  }
}

export async function initializeStorageBoot(): Promise<BootInitResult> {
  if (bootState === 'ready' && hydratedGeneration !== 'G0') {
    return { status: 'ready', activeGeneration, activeRevision };
  }
  if (bootInFlight) {
    return bootInFlight;
  }
  if (
    typeof window !== 'undefined' &&
    !usingInjectedTestDriver &&
    (!('indexedDB' in window) || !window.indexedDB)
  ) {
    lastBootError =
      'Trình duyệt hiện không hỗ trợ hoặc đã tắt IndexedDB nên ScholarOS không thể lưu dữ liệu học tập bền vững.';
    bootState = 'recovery';
    staleGenerationFenced = true;
    const missingIdbRes: BootInitResult = {
      status: 'recovery',
      activeGeneration,
      activeRevision,
      error: lastBootError,
    };
    emitBootStateChange();
    return missingIdbRes;
  }
  bootState = 'booting';
  lastBootError = null;

  bootInFlight = (async (): Promise<BootInitResult> => {
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window && !broadcast) {
        broadcast = new BroadcastChannel('scholaros_core_sync');
        broadcast.onmessage = (event) => {
          const msg = event.data as
            | {
                type?: string;
                activeGeneration?: string;
                revision?: number;
                active?: boolean;
                ownerTabId?: string;
              }
            | undefined;
          if (
            msg?.type === 'GENERATION_CHANGED' &&
            typeof msg.activeGeneration === 'string' &&
            typeof msg.revision === 'number'
          ) {
            applyExternalGenerationNotice(msg.activeGeneration, msg.revision);
          } else if (
            msg?.type === 'RESTORE_STATE' &&
            typeof msg.active === 'boolean' &&
            msg.ownerTabId !== getCurrentTabId()
          ) {
            setExternalRestoreActive(msg.active);
          }
        };
      }

      if (
        typeof window !== 'undefined' &&
        typeof window.addEventListener === 'function' &&
        !crossTabListenersBound
      ) {
        crossTabListenersBound = true;
        window.addEventListener('storage', (event) => {
          if (event.key === RESTORE_LEASE_LS_KEY) {
            setExternalRestoreActive(hasActiveExternalRestoreLease(getCurrentTabId()));
            return;
          }
          if (event.key !== ACTIVE_GENERATION_LS_KEY || !event.newValue) return;
          try {
            const parsed = JSON.parse(event.newValue) as {
              activeGeneration?: string;
              revision?: number;
            };
            if (
              typeof parsed.activeGeneration === 'string' &&
              typeof parsed.revision === 'number'
            ) {
              applyExternalGenerationNotice(parsed.activeGeneration, parsed.revision);
            }
          } catch {
            // Ignore malformed storage payload
          }
        });
        window.addEventListener('focus', () => {
          void isCurrentGenerationAuthoritative();
        });
      }

      return await withBootRecoveryExclusiveLock(async (hasWebLock) => {
        const driver = getActiveDriver();
        const existingMeta = await driver.get<GenerationMeta>('meta', 'generations');
        const preBootMeta: GenerationMeta = existingMeta || {
          id: 'generations',
          activeGeneration: 'G0',
          revision: 0,
          updatedAt: new Date().toISOString(),
          schemaVersion: STORAGE_SCHEMA_VERSION,
        };

        const journalRecovery = await recoverPendingRestoreIfNeeded(driver, preBootMeta, {
          hasWebLock,
        });
        if (journalRecovery.error) {
          lastBootError = journalRecovery.error;
          bootState = 'recovery';
          staleGenerationFenced = true;
          const result: BootInitResult = {
            status: 'recovery',
            activeGeneration: preBootMeta.activeGeneration,
            activeRevision: preBootMeta.revision,
            error: journalRecovery.error,
          };
          emitBootStateChange();
          return result;
        }
        if (journalRecovery.recovered) {
          broadcastRestoreLeaseState(false);
        }

        let authoritativeMeta: GenerationMeta;
        if (existingMeta) {
          authoritativeMeta = existingMeta;
          activeGeneration = existingMeta.activeGeneration;
          activeRevision = existingMeta.revision;
        } else {
          const initMeta: GenerationMeta = {
            id: 'generations',
            activeGeneration: 'G1',
            revision: 1,
            updatedAt: new Date().toISOString(),
            schemaVersion: STORAGE_SCHEMA_VERSION,
          };
          await driver.put('meta', 'generations', initMeta);
          authoritativeMeta = initMeta;
          activeGeneration = initMeta.activeGeneration;
          activeRevision = initMeta.revision;
        }

        writeActiveGenerationMarker(authoritativeMeta);
        hydratedGeneration = activeGeneration;
        hydratedRevision = activeRevision;
        staleGenerationFenced = false;
        bootState = driver.kind === 'indexeddb' ? 'ready' : 'degraded';
        return { status: bootState, activeGeneration, activeRevision };
      });
    } catch (err) {
      lastBootError = err instanceof Error ? err.message : 'Lỗi khởi tạo bộ nhớ ScholarOSCore.';
      // Fail closed into recovery mode whenever journal status, cross-tab lock, or durable driver fails
      bootState = 'recovery';
      staleGenerationFenced = true;
      const result: BootInitResult = {
        status: 'recovery',
        activeGeneration,
        activeRevision,
        error: lastBootError,
      };
      emitBootStateChange();
      return result;
    } finally {
      bootInFlight = null;
    }
  })();

  return bootInFlight;
}

export async function commitGenerationSnapshot(params: {
  nextGeneration?: string;
  expectedJournalOwnerTabId?: string;
  records: Array<{ store: CoreDomainStoreName; key: string; value: unknown }>;
  quarantineRecords?: QuarantineRecord[];
}): Promise<GenerationMeta> {
  const driver = getActiveDriver();
  const nextGen =
    params.nextGeneration || `G${Math.max(1, activeRevision + 1)}`;
  const meta = await driver.switchGenerationAtomic({
    expectedActiveGeneration: activeGeneration === 'G0' ? undefined : activeGeneration,
    expectedRevision: activeRevision === 0 ? undefined : activeRevision,
    expectedJournalOwnerTabId: params.expectedJournalOwnerTabId,
    nextGeneration: nextGen,
    records: params.records,
    quarantineRecords: params.quarantineRecords,
  });
  notifyGenerationChanged(meta);
  return meta;
}

const bootResetTestHooks = new Set<() => void>();

export function registerBootResetHookForTests(cb: () => void): () => void {
  bootResetTestHooks.add(cb);
  return () => {
    bootResetTestHooks.delete(cb);
  };
}

export function resetBootStateForTests(): void {
  bootState = typeof window === 'undefined' ? 'ready' : 'cold';
  activeGeneration = 'G0';
  activeRevision = 0;
  hydratedGeneration = 'G0';
  hydratedRevision = 0;
  staleGenerationFenced = false;
  restoreInProgress = false;
  externalRestoreActive = false;
  externalRestoreSignaledAt = 0;
  migrationInProgress = false;
  lastBootError = null;
  activeDriver = null;
  usingInjectedTestDriver = false;
  bootInFlight = null;
  crossTabListenersBound = false;
  bootStateListeners.clear();
  for (const hook of bootResetTestHooks) {
    try {
      hook();
    } catch {
      // Isolate test reset hook errors
    }
  }
}
