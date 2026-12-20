import type { ScholarData } from '../types';
import {
  canPersist,
  getGenerationState,
  isCurrentGenerationAuthoritative,
  isStaleGenerationFenced,
  reconcileExternalRestoreState,
} from '../storage/bootstrap';
import {
  saveLocalDataWithStatus,
  type SaveLocalDataOptions,
  type SaveLocalDataStatus,
} from './storage';
import { reconcileProfileSnapshots3Way } from './profileMerge';

export interface RevisionedProfileSnapshot {
  generationKey: string;
  epoch: number;
  editRevision: number;
  data: ScholarData;
  replaceAll?: boolean;
  preserveDurableSettings?: boolean;
}

export interface ProfileAutosaveCoordinatorDeps {
  saveWithStatus?: (
    data: ScholarData,
    options?: SaveLocalDataOptions
  ) => Promise<SaveLocalDataStatus>;
  canPersist?: () => boolean;
  isStaleGenerationFenced?: () => boolean;
  getGenerationKey?: () => string;
  reconcileExternalRestoreState?: () => Promise<boolean>;
  isCurrentGenerationAuthoritative?: () => Promise<boolean>;
  debounceMs?: number;
  onPendingChange?: (hasPending: boolean) => void;
  onExternalRestoreBlockingChange?: (blocking: boolean) => void;
  onReconciledCommit?: (committed: ScholarData, submittedTarget: ScholarData) => void;
}

export interface ProfileAutosaveCoordinatorState {
  epoch: number;
  generationKey: string;
  latestEditRevision: number;
  persistedEditRevision: number;
  pendingRetry: boolean;
  hasPendingUnsavedEdit: boolean;
}

function defaultGenerationKey(): string {
  const { activeGeneration, activeRevision } = getGenerationState();
  return `${activeGeneration}:${activeRevision}`;
}

/**
 * Coordinates ordinary debounced profile autosaves and lock/rollback retry flushes.
 *
 * Guarantees:
 * 1. Every user edit within a storage generation receives a monotonically increasing editRevision.
 * 2. Newer edits immediately supersede older pending snapshots (no stale snapshot buffer remains).
 * 3. Ordinary saves and delayed retry flushes are serialized through a single-flight drain loop.
 * 4. Every persistence attempt rechecks revision & generation authority immediately before writing.
 */
export class ProfileAutosaveCoordinator {
  private readonly saveWithStatus: (
    data: ScholarData,
    options?: SaveLocalDataOptions
  ) => Promise<SaveLocalDataStatus>;
  private readonly checkCanPersist: () => boolean;
  private readonly checkStaleFenced: () => boolean;
  private readonly readGenerationKey: () => string;
  private readonly reconcileExternalRestore: () => Promise<boolean>;
  private readonly checkAuthoritative: () => Promise<boolean>;
  private readonly debounceMs: number;
  private readonly onPendingChange?: (hasPending: boolean) => void;
  private readonly onExternalRestoreBlockingChange?: (blocking: boolean) => void;
  private readonly onReconciledCommit?: (
    committed: ScholarData,
    submittedTarget: ScholarData
  ) => void;

  private epoch = 1;
  private generationKey = '';
  private latestEditRevision = 0;
  private persistedEditRevision = 0;
  private latestSnapshot: RevisionedProfileSnapshot | null = null;
  private committedBaseData: ScholarData | null = null;
  private committedWriteRevision = 0;
  private pendingRetry = false;
  private disposed = false;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private activeFlush: Promise<void> | null = null;
  private activeFlushToken = 0;
  private rerunAfterFlush = false;
  private pendingReconcileOnRerun = false;

  constructor(deps: ProfileAutosaveCoordinatorDeps = {}) {
    this.saveWithStatus = deps.saveWithStatus ?? saveLocalDataWithStatus;
    this.checkCanPersist = deps.canPersist ?? canPersist;
    this.checkStaleFenced = deps.isStaleGenerationFenced ?? isStaleGenerationFenced;
    this.readGenerationKey = deps.getGenerationKey ?? defaultGenerationKey;
    this.reconcileExternalRestore =
      deps.reconcileExternalRestoreState ?? reconcileExternalRestoreState;
    this.checkAuthoritative =
      deps.isCurrentGenerationAuthoritative ?? isCurrentGenerationAuthoritative;
    this.debounceMs = typeof deps.debounceMs === 'number' ? deps.debounceMs : 150;
    this.onPendingChange = deps.onPendingChange;
    this.onExternalRestoreBlockingChange = deps.onExternalRestoreBlockingChange;
    this.onReconciledCommit = deps.onReconciledCommit;
  }

  setCommittedBase(data: ScholarData, writeRevision?: number): void {
    this.committedBaseData = data;
    if (typeof writeRevision === 'number' && Number.isFinite(writeRevision) && writeRevision >= 0) {
      this.committedWriteRevision = writeRevision;
    }
  }

  private setPendingRetry(next: boolean): void {
    if (this.pendingRetry === next) return;
    this.pendingRetry = next;
    this.onPendingChange?.(next);
  }

  private clearDebounceTimer(): void {
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }

  hasPendingUnsavedEdit(): boolean {
    return Boolean(
      this.latestSnapshot &&
        this.latestSnapshot.epoch === this.epoch &&
        this.latestSnapshot.generationKey === this.generationKey &&
        this.latestSnapshot.editRevision > this.persistedEditRevision
    );
  }

  hasPendingRetry(): boolean {
    return this.pendingRetry && this.hasPendingUnsavedEdit();
  }

  getState(): ProfileAutosaveCoordinatorState {
    return {
      epoch: this.epoch,
      generationKey: this.generationKey,
      latestEditRevision: this.latestEditRevision,
      persistedEditRevision: this.persistedEditRevision,
      pendingRetry: this.pendingRetry,
      hasPendingUnsavedEdit: this.hasPendingUnsavedEdit(),
    };
  }

  /**
   * Invalidates all pending & in-flight edits from a previous generation (e.g. G1 -> G2 restore).
   * Detaches any prior activeFlush reference so a generation reset can never inherit a completed promise.
   */
  resetForGenerationChange(nextGenerationKey?: string): void {
    this.clearDebounceTimer();
    this.epoch += 1;
    this.activeFlushToken += 1;
    this.activeFlush = null;
    this.generationKey = nextGenerationKey ?? this.readGenerationKey();
    this.latestEditRevision = 0;
    this.persistedEditRevision = 0;
    this.latestSnapshot = null;
    this.committedBaseData = null;
    this.committedWriteRevision = 0;
    this.rerunAfterFlush = false;
    this.pendingReconcileOnRerun = false;
    this.setPendingRetry(false);
  }

  /**
   * Records a new profile state in the active generation, superseding any earlier pending edit.
   */
  recordEdit(
    data: ScholarData,
    options?: { immediate?: boolean; replaceAll?: boolean; preserveDurableSettings?: boolean }
  ): number | null {
    if (this.disposed || this.checkStaleFenced()) {
      return null;
    }

    const genKey = this.readGenerationKey();
    if (this.generationKey && this.generationKey !== genKey) {
      this.epoch += 1;
      this.latestEditRevision = 0;
      this.persistedEditRevision = 0;
      this.latestSnapshot = null;
      this.committedBaseData = null;
      this.committedWriteRevision = 0;
    }
    this.generationKey = genKey;

    this.clearDebounceTimer();
    this.latestEditRevision += 1;
    const rev = this.latestEditRevision;
    this.latestSnapshot = {
      generationKey: genKey,
      epoch: this.epoch,
      editRevision: rev,
      data,
      ...(options?.replaceAll ? { replaceAll: true } : {}),
      ...(options?.preserveDurableSettings ? { preserveDurableSettings: true } : {}),
    };

    if (!this.checkCanPersist()) {
      if (!this.checkStaleFenced()) {
        this.setPendingRetry(true);
      }
      return rev;
    }

    if (options?.immediate) {
      void this.flush({ reconcileFirst: false });
      return rev;
    }

    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      void this.flush({ reconcileFirst: false });
    }, this.debounceMs);

    return rev;
  }

  /**
   * Flushes the latest unsaved edit through the serialized single-flight loop.
   * Safe to invoke from debounced autosave, unlock events, or the 250ms retry poll.
   */
  async flush(options?: { reconcileFirst?: boolean }): Promise<void> {
    if (this.disposed) return;

    if (!this.hasPendingUnsavedEdit()) {
      if (this.persistedEditRevision >= this.latestEditRevision) {
        this.setPendingRetry(false);
      }
      return;
    }

    if (options?.reconcileFirst) {
      this.pendingReconcileOnRerun = true;
    }

    if (this.activeFlush) {
      this.rerunAfterFlush = true;
      return this.activeFlush;
    }

    const reconcile = Boolean(options?.reconcileFirst || this.pendingReconcileOnRerun);
    this.pendingReconcileOnRerun = false;
    const token = ++this.activeFlushToken;

    // Defer runDrainLoop via Promise.resolve().then(...) so activeFlush is established BEFORE
    // runDrainLoop can execute a synchronous early return, and bind cleanup strictly to this token.
    const promise = Promise.resolve()
      .then(() => this.runDrainLoop(reconcile, token))
      .finally(() => {
        if (this.activeFlush === promise && this.activeFlushToken === token) {
          this.activeFlush = null;
          if (!this.disposed && this.rerunAfterFlush && this.hasPendingUnsavedEdit()) {
            const nextReconcile = this.pendingReconcileOnRerun;
            this.rerunAfterFlush = false;
            this.pendingReconcileOnRerun = false;
            void this.flush({ reconcileFirst: nextReconcile });
          }
        }
      });

    this.activeFlush = promise;
    return promise;
  }

  activate(): void {
    this.disposed = false;
  }

  dispose(): void {
    this.disposed = true;
    this.clearDebounceTimer();
    this.activeFlushToken += 1;
    this.activeFlush = null;
    this.rerunAfterFlush = false;
    this.pendingReconcileOnRerun = false;
  }

  private async runDrainLoop(initialReconcile: boolean, token: number): Promise<void> {
    let shouldReconcile = initialReconcile;
    while (!this.disposed && this.activeFlushToken === token) {
      this.rerunAfterFlush = false;
      if (this.pendingReconcileOnRerun) {
        shouldReconcile = true;
        this.pendingReconcileOnRerun = false;
      }

      if (this.checkStaleFenced()) {
        return;
      }

      if (!this.hasPendingUnsavedEdit()) {
        this.setPendingRetry(false);
        if (this.rerunAfterFlush) continue;
        return;
      }

      if (shouldReconcile) {
        shouldReconcile = false;
        const stillBlocked = await this.reconcileExternalRestore();
        if (this.disposed || this.activeFlushToken !== token) return;
        this.onExternalRestoreBlockingChange?.(stillBlocked);
        if (stillBlocked || this.checkStaleFenced()) {
          return;
        }
        const authoritative = await this.checkAuthoritative();
        if (this.disposed || this.activeFlushToken !== token || !authoritative || !this.checkCanPersist()) {
          return;
        }
      }

      // Re-read latest snapshot AFTER all async reconciliation checks so we never persist stale data
      const target = this.latestSnapshot;
      if (
        !target ||
        target.epoch !== this.epoch ||
        target.generationKey !== this.generationKey ||
        target.editRevision <= this.persistedEditRevision
      ) {
        if (this.persistedEditRevision >= this.latestEditRevision) {
          this.setPendingRetry(false);
        }
        if (this.rerunAfterFlush) continue;
        return;
      }

      if (!this.checkCanPersist()) {
        if (!this.checkStaleFenced()) {
          this.setPendingRetry(true);
        }
        return;
      }

      const isSuperseded = () =>
        this.disposed ||
        this.activeFlushToken !== token ||
        this.epoch !== target.epoch ||
        this.generationKey !== target.generationKey ||
        this.latestEditRevision !== target.editRevision ||
        target.editRevision <= this.persistedEditRevision;

      let commitCallbackInvoked = false;
      const status = await this.saveWithStatus(target.data, {
        isSuperseded,
        baseData: target.replaceAll ? undefined : this.committedBaseData,
        baseWriteRevision: this.committedWriteRevision,
        replaceAll: target.replaceAll,
        preserveDurableSettings: target.preserveDurableSettings,
        onCommitted: ({ data: committedData, writeRevision, reconciledFromDurable }) => {
          commitCallbackInvoked = true;
          if (target.epoch !== this.epoch || target.generationKey !== this.generationKey) return;
          this.committedBaseData = committedData;
          this.committedWriteRevision = writeRevision;
          if (reconciledFromDurable) {
            if (
              this.latestSnapshot &&
              this.latestSnapshot.editRevision > target.editRevision &&
              !this.latestSnapshot.replaceAll
            ) {
              this.latestSnapshot.data = reconcileProfileSnapshots3Way(
                target.data,
                this.latestSnapshot.data,
                committedData
              );
            }
            this.onReconciledCommit?.(committedData, target.data);
          }
        },
      });
      if (this.disposed || this.activeFlushToken !== token) return;

      if (status === 'saved') {
        if (target.epoch === this.epoch && target.generationKey === this.generationKey) {
          if (!commitCallbackInvoked) {
            this.committedBaseData = target.data;
          }
          this.persistedEditRevision = Math.max(
            this.persistedEditRevision,
            target.editRevision
          );
          if (this.persistedEditRevision >= this.latestEditRevision) {
            this.clearDebounceTimer();
            this.setPendingRetry(false);
          }
        }
      } else if (status === 'blocked') {
        if (
          !this.checkStaleFenced() &&
          target.epoch === this.epoch &&
          target.generationKey === this.generationKey &&
          this.persistedEditRevision < this.latestEditRevision
        ) {
          this.setPendingRetry(true);
        }
        // Stop tight-looping while blocked; unlock event or 250ms poll will retry
        return;
      } else if (status === 'superseded') {
        // A newer revision arrived before storage was mutated; if no debounce timer is
        // pending for that newer revision in the current epoch, drain it immediately.
        if (
          this.debounceTimer === null &&
          this.hasPendingUnsavedEdit() &&
          this.checkCanPersist() &&
          !this.checkStaleFenced()
        ) {
          this.rerunAfterFlush = true;
        }
      }

      if (!this.rerunAfterFlush) {
        return;
      }
    }
  }
}

/**
 * Reconciles user edits made before initial IndexedDB hydration completed against the
 * hydrated IndexedDB profile so early edits are NEVER silently dropped.
 *
 * - If IndexedDB is older or at the same timestamp as `bootBase`, `preEdit` wins directly.
 * - If IndexedDB is strictly newer, keeps `normalizedIdb` while applying every top-level
 *   property the user modified relative to `bootBase`.
 */
export function reconcilePreHydrationEdit(
  bootBase: ScholarData,
  preEdit: ScholarData,
  normalizedIdb: ScholarData
): ScholarData {
  const idbIsNewer =
    !bootBase.updatedAt ||
    (Boolean(normalizedIdb.updatedAt) && normalizedIdb.updatedAt > bootBase.updatedAt);
  if (!idbIsNewer) {
    return preEdit;
  }

  const merged: Record<string, unknown> = { ...(normalizedIdb as unknown as Record<string, unknown>) };
  const baseRec = bootBase as unknown as Record<string, unknown>;
  const editRec = preEdit as unknown as Record<string, unknown>;
  for (const key of Object.keys(editRec)) {
    if (key === 'updatedAt') continue;
    if (editRec[key] !== baseRec[key]) {
      merged[key] = editRec[key];
    }
  }
  return merged as unknown as ScholarData;
}
