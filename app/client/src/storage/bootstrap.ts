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
  recoverPendingRestoreIfNeeded,
  withBootRecoveryExclusiveLock,
} from './restoreJournal';

let activeDriver: StorageDriver | null = null;
let bootState: BootState = typeof window === 'undefined' ? 'ready' : 'cold';
let activeGeneration = 'G0';
let activeRevision = 0;
let restoreInProgress = false;
let migrationInProgress = false;
let broadcast: BroadcastChannel | null = null;
let lastBootError: string | null = null;
let usingInjectedTestDriver = false;
let bootInFlight: Promise<BootInitResult> | null = null;

function createDriver(): StorageDriver {
  if (typeof window !== 'undefined' && 'indexedDB' in window) {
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

export function syncGenerationState(meta: GenerationMeta): void {
  activeGeneration = meta.activeGeneration;
  activeRevision = meta.revision;
}

export function markRecoveryRequired(reason: string): void {
  bootState = 'recovery';
  lastBootError = reason;
}

export function canPersist(): boolean {
  if (typeof window === 'undefined') return true;
  if (restoreInProgress || migrationInProgress) return false;
  if (bootState === 'ready') return true;
  if (bootState === 'degraded') {
    return usingInjectedTestDriver || !('indexedDB' in window);
  }
  return false;
}

export function setRestoreInProgress(active: boolean): void {
  restoreInProgress = active;
}

export function isRestoreInProgress(): boolean {
  return restoreInProgress;
}

export function getLastBootError(): string | null {
  return lastBootError;
}

export function notifyGenerationChanged(meta: GenerationMeta): void {
  activeGeneration = meta.activeGeneration;
  activeRevision = meta.revision;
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

export interface BootInitResult {
  status: BootState;
  activeGeneration: string;
  activeRevision: number;
  error?: string;
}

export async function initializeStorageBoot(): Promise<BootInitResult> {
  if (bootState === 'ready') {
    return { status: 'ready', activeGeneration, activeRevision };
  }
  if (bootInFlight) {
    return bootInFlight;
  }
  bootState = 'booting';
  lastBootError = null;

  bootInFlight = (async (): Promise<BootInitResult> => {
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window && !broadcast) {
        broadcast = new BroadcastChannel('scholaros_core_sync');
        broadcast.onmessage = (event) => {
          const msg = event.data as
            | { type?: string; activeGeneration?: string; revision?: number }
            | undefined;
          if (
            msg?.type === 'GENERATION_CHANGED' &&
            typeof msg.activeGeneration === 'string' &&
            typeof msg.revision === 'number' &&
            msg.activeGeneration !== activeGeneration
          ) {
            activeGeneration = msg.activeGeneration;
            activeRevision = msg.revision;
            window.dispatchEvent(new CustomEvent('scholaros:core-generation-changed', { detail: msg }));
          }
        };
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
          return {
            status: 'recovery',
            activeGeneration: preBootMeta.activeGeneration,
            activeRevision: preBootMeta.revision,
            error: journalRecovery.error,
          };
        }

        if (existingMeta) {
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
          activeGeneration = initMeta.activeGeneration;
          activeRevision = initMeta.revision;
        }

        bootState = driver.kind === 'indexeddb' ? 'ready' : 'degraded';
        return { status: bootState, activeGeneration, activeRevision };
      });
    } catch (err) {
      lastBootError = err instanceof Error ? err.message : 'Lỗi khởi tạo bộ nhớ ScholarOSCore.';
      // Fail closed into recovery mode whenever journal status, cross-tab lock, or durable driver fails
      bootState = 'recovery';
      return { status: 'recovery', activeGeneration, activeRevision, error: lastBootError };
    } finally {
      bootInFlight = null;
    }
  })();

  return bootInFlight;
}

export async function commitGenerationSnapshot(params: {
  nextGeneration?: string;
  records: Array<{ store: CoreDomainStoreName; key: string; value: unknown }>;
  quarantineRecords?: QuarantineRecord[];
}): Promise<GenerationMeta> {
  const driver = getActiveDriver();
  const nextGen =
    params.nextGeneration || `G${Math.max(1, activeRevision + 1)}`;
  const meta = await driver.switchGenerationAtomic({
    expectedActiveGeneration: activeGeneration === 'G0' ? undefined : activeGeneration,
    expectedRevision: activeRevision === 0 ? undefined : activeRevision,
    nextGeneration: nextGen,
    records: params.records,
    quarantineRecords: params.quarantineRecords,
  });
  notifyGenerationChanged(meta);
  return meta;
}

export function resetBootStateForTests(): void {
  bootState = typeof window === 'undefined' ? 'ready' : 'cold';
  activeGeneration = 'G0';
  activeRevision = 0;
  restoreInProgress = false;
  migrationInProgress = false;
  lastBootError = null;
  activeDriver = null;
  usingInjectedTestDriver = false;
  bootInFlight = null;
}
