import {
  EXTERNAL_RESTORE_STATE_EVENT,
  canPersist,
  getGenerationState,
  isCurrentGenerationAuthoritative,
  isStaleGenerationFenced,
  registerBootResetHookForTests,
} from '../storage/bootstrap';
import {
  announceSharedMediaPending,
  clearLocalSharedMediaPending,
  markSharedMediaCommitted,
  resetLocalMediaSyncScopeForTests,
  waitForLocalMediaWriterLock,
  type MediaSyncScope,
  type SharedMediaAnnounceResult,
} from '../storage/mediaSyncState';
import { withOrdinaryPersistLock } from '../storage/restoreJournal';

type DurableWriteOutcome = 'saved' | 'superseded' | 'blocked' | 'discarded';

interface QueuedSnapshot<T> {
  epoch: number;
  generationKey: string;
  seq: number;
  payload: T;
}

export interface DurableSnapshotRetryQueueOptions<T> {
  scope: MediaSyncScope;
  writeDurable: (snapshot: T) => Promise<{ ok: boolean; error?: string }>;
  detectHasMedia?: (snapshot: T) => boolean;
  retryDelayMs?: number;
}

function readLiveGenerationKey(): string {
  const { activeGeneration, activeRevision } = getGenerationState();
  return `${activeGeneration}:${activeRevision}`;
}

/**
 * Serialized, generation-scoped durable write & retry queue for media-rich snapshots
 * (chat threads and tutor overlay history).
 *
 * Guarantees:
 * 1. Lock-denied writes (e.g., while another tab holds the exclusive boot recovery Web Lock)
 *    retain the latest full-media snapshot and retry automatically once the lock is released.
 * 2. Newer writes immediately supersede older pending snapshots in monotonic order.
 * 3. Obsolete writes from a previous generation are immediately discarded when a newer
 *    generation becomes authoritative.
 * 4. Pending snapshots are cleared ONLY after confirmed durable persistence (`ok === true`).
 * 5. Active flush promises are microtask-deferred and token-bound so an early blocked return
 *    can never wedge the queue.
 */
export class DurableSnapshotRetryQueue<T> {
  private readonly scope: MediaSyncScope;
  private readonly writeDurable: (snapshot: T) => Promise<{ ok: boolean; error?: string }>;
  private readonly detectHasMedia?: (snapshot: T) => boolean;
  private readonly retryDelayMs: number;

  private epoch = 1;
  private generationKey = '';
  private latestSeq = 0;
  private persistedSeq = 0;
  private latestSnapshot: QueuedSnapshot<T> | null = null;
  private activeFlush: Promise<boolean> | null = null;
  private activeFlushToken = 0;
  private rerunAfterFlush = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private lastAnnounceLsPublished = true;
  private boundWindow: Window | null = null;
  private readonly onExternalRestoreEvent: (ev: Event) => void;
  private readonly onGenerationChangedEvent: (ev: Event) => void;

  constructor(options: DurableSnapshotRetryQueueOptions<T>) {
    this.scope = options.scope;
    this.writeDurable = options.writeDurable;
    this.detectHasMedia = options.detectHasMedia;
    this.retryDelayMs = typeof options.retryDelayMs === 'number' ? options.retryDelayMs : 100;

    this.onExternalRestoreEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ active?: boolean }> | undefined)?.detail;
      if (detail?.active === false && this.hasPending()) {
        this.clearRetryTimer();
        void this.flush();
      }
    };

    this.onGenerationChangedEvent = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{ activeGeneration?: string; revision?: number }> | undefined
      )?.detail;
      const nextKey =
        detail?.activeGeneration && typeof detail.revision === 'number'
          ? `${detail.activeGeneration}:${detail.revision}`
          : undefined;
      this.invalidateForGenerationChange(nextKey);
    };

    registerBootResetHookForTests(() => {
      this.resetForTests();
    });
  }

  private ensureWindowListeners(): void {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
      return;
    }
    if (this.boundWindow === window) {
      return;
    }
    this.detachWindowListeners();
    this.boundWindow = window;
    try {
      window.addEventListener(
        EXTERNAL_RESTORE_STATE_EVENT,
        this.onExternalRestoreEvent as EventListener
      );
      window.addEventListener(
        'scholaros:core-generation-changed',
        this.onGenerationChangedEvent as EventListener
      );
    } catch {
      // Ignore event listener restrictions in minimal environments
    }
  }

  private detachWindowListeners(): void {
    if (!this.boundWindow) return;
    try {
      if (typeof this.boundWindow.removeEventListener === 'function') {
        this.boundWindow.removeEventListener(
          EXTERNAL_RESTORE_STATE_EVENT,
          this.onExternalRestoreEvent as EventListener
        );
        this.boundWindow.removeEventListener(
          'scholaros:core-generation-changed',
          this.onGenerationChangedEvent as EventListener
        );
      }
    } catch {
      // Ignore cleanup errors
    }
    this.boundWindow = null;
  }

  private clearRetryTimer(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private scheduleRetry(): void {
    if (!this.hasPending() || isStaleGenerationFenced()) {
      this.clearRetryTimer();
      return;
    }
    if (this.retryTimer !== null) return;
    const timer = setTimeout(() => {
      this.retryTimer = null;
      if (!this.hasPending()) return;
      if (isStaleGenerationFenced()) {
        this.discardPending();
        return;
      }
      void this.flush();
    }, this.retryDelayMs);
    if (typeof (timer as unknown as { unref?: () => void }).unref === 'function') {
      (timer as unknown as { unref: () => void }).unref();
    }
    this.retryTimer = timer;
  }

  private discardPending(): void {
    this.clearRetryTimer();
    this.latestSnapshot = null;
    this.persistedSeq = this.latestSeq;
    this.rerunAfterFlush = false;
    this.lastAnnounceLsPublished = true;
    clearLocalSharedMediaPending(this.scope);
  }

  hasPending(): boolean {
    return Boolean(
      this.latestSnapshot &&
        this.latestSnapshot.epoch === this.epoch &&
        this.latestSnapshot.generationKey === this.generationKey &&
        this.latestSnapshot.seq > this.persistedSeq
    );
  }

  getVersionToken(): string {
    return `${this.epoch}:${this.generationKey}:${this.latestSeq}:${this.persistedSeq}`;
  }

  enqueue(payload: T): SharedMediaAnnounceResult {
    if (typeof window === 'undefined' || isStaleGenerationFenced()) {
      return {
        lsPublished: false,
        hasWebLocks: false,
        hasBroadcastChannel: false,
        coordinated: false,
      };
    }
    this.ensureWindowListeners();

    const genKey = readLiveGenerationKey();
    if (this.generationKey && this.generationKey !== genKey) {
      this.invalidateForGenerationChange(genKey);
    }
    this.generationKey = genKey;

    this.clearRetryTimer();
    this.latestSeq += 1;
    const seq = this.latestSeq;
    this.latestSnapshot = {
      epoch: this.epoch,
      generationKey: genKey,
      seq,
      payload,
    };

    // Synchronously publish pending state in shared localStorage (verified) + Web Lock + BroadcastChannel
    // BEFORE caller writes compacted records.
    const announce = announceSharedMediaPending({
      scope: this.scope,
      generationKey: genKey,
      seq,
      hasMedia: this.detectHasMedia ? this.detectHasMedia(payload) : true,
    });
    this.lastAnnounceLsPublished = announce.lsPublished;

    void this.flush();
    return announce;
  }

  /**
   * Discards any pending/in-flight writes from a previous generation or superseded durable restore.
   */
  invalidateForGenerationChange(nextGenerationKey?: string): void {
    this.clearRetryTimer();
    this.epoch += 1;
    this.activeFlushToken += 1;
    this.activeFlush = null;
    this.rerunAfterFlush = false;
    this.lastAnnounceLsPublished = true;
    this.generationKey = nextGenerationKey ?? readLiveGenerationKey();
    this.latestSeq = 0;
    this.persistedSeq = 0;
    this.latestSnapshot = null;
    clearLocalSharedMediaPending(this.scope);
  }

  resetForTests(): void {
    this.detachWindowListeners();
    this.clearRetryTimer();
    this.epoch += 1;
    this.activeFlushToken += 1;
    this.activeFlush = null;
    this.rerunAfterFlush = false;
    this.lastAnnounceLsPublished = true;
    this.generationKey = '';
    this.latestSeq = 0;
    this.persistedSeq = 0;
    this.latestSnapshot = null;
    resetLocalMediaSyncScopeForTests(this.scope);
  }

  async flush(): Promise<boolean> {
    if (!this.hasPending()) {
      this.clearRetryTimer();
      return true;
    }

    if (this.activeFlush) {
      this.rerunAfterFlush = true;
      return this.activeFlush;
    }

    const token = ++this.activeFlushToken;
    const promise = Promise.resolve()
      .then(() => this.runDrainLoop(token))
      .finally(() => {
        if (this.activeFlush === promise && this.activeFlushToken === token) {
          this.activeFlush = null;
          if (this.rerunAfterFlush && this.hasPending()) {
            this.rerunAfterFlush = false;
            void this.flush();
          }
        }
      });

    this.activeFlush = promise;
    return promise;
  }

  private async runDrainLoop(token: number): Promise<boolean> {
    while (this.activeFlushToken === token) {
      this.rerunAfterFlush = false;

      if (isStaleGenerationFenced()) {
        this.discardPending();
        return false;
      }

      const target = this.latestSnapshot;
      const liveGenKey = readLiveGenerationKey();
      if (!target || target.epoch !== this.epoch || target.generationKey !== this.generationKey) {
        if (!this.hasPending()) this.clearRetryTimer();
        return !this.hasPending();
      }
      if (target.generationKey !== liveGenKey) {
        this.discardPending();
        return false;
      }
      if (target.seq <= this.persistedSeq) {
        this.latestSnapshot = null;
        this.clearRetryTimer();
        if (this.rerunAfterFlush) continue;
        return true;
      }

      if (!canPersist()) {
        if (isStaleGenerationFenced()) {
          this.discardPending();
          return false;
        }
        this.scheduleRetry();
        return false;
      }

      const lockReady = await waitForLocalMediaWriterLock();
      if (this.activeFlushToken !== token) {
        return false;
      }
      if (!lockReady && !this.lastAnnounceLsPublished) {
        const retryAnnounce = announceSharedMediaPending({
          scope: this.scope,
          generationKey: target.generationKey,
          seq: target.seq,
          hasMedia: this.detectHasMedia ? this.detectHasMedia(target.payload) : true,
        });
        this.lastAnnounceLsPublished = retryAnnounce.lsPublished;
        if (!retryAnnounce.coordinated) {
          this.scheduleRetry();
          return false;
        }
      }

      const isSuperseded = () =>
        this.activeFlushToken !== token ||
        this.epoch !== target.epoch ||
        this.generationKey !== target.generationKey ||
        this.latestSeq !== target.seq ||
        target.seq <= this.persistedSeq ||
        readLiveGenerationKey() !== target.generationKey ||
        isStaleGenerationFenced();

      const lockOutcome = await withOrdinaryPersistLock<DurableWriteOutcome>(async () => {
        if (this.activeFlushToken !== token) {
          return 'discarded';
        }
        if (isStaleGenerationFenced() || readLiveGenerationKey() !== target.generationKey) {
          return 'discarded';
        }
        if (isSuperseded()) {
          return 'superseded';
        }
        if (!canPersist()) {
          return 'blocked';
        }
        const authoritative = await isCurrentGenerationAuthoritative();
        if (this.activeFlushToken !== token) {
          return 'discarded';
        }
        if (!authoritative) {
          return isStaleGenerationFenced() || readLiveGenerationKey() !== target.generationKey
            ? 'discarded'
            : 'blocked';
        }
        if (isSuperseded()) {
          return 'superseded';
        }
        const writeRes = await this.writeDurable(target.payload);
        return writeRes.ok ? 'saved' : 'blocked';
      });

      if (this.activeFlushToken !== token) {
        return false;
      }

      const outcome: DurableWriteOutcome = lockOutcome ?? 'blocked';

      if (outcome === 'saved') {
        markSharedMediaCommitted({
          scope: this.scope,
          generationKey: target.generationKey,
          seq: target.seq,
        });
        if (target.epoch === this.epoch && target.generationKey === this.generationKey) {
          this.persistedSeq = Math.max(this.persistedSeq, target.seq);
          if (this.persistedSeq >= this.latestSeq) {
            this.latestSnapshot = null;
            this.lastAnnounceLsPublished = true;
            this.clearRetryTimer();
          } else {
            this.rerunAfterFlush = true;
          }
        }
      } else if (outcome === 'discarded') {
        if (target.epoch === this.epoch) {
          this.discardPending();
        }
        return false;
      } else if (outcome === 'blocked') {
        if (isStaleGenerationFenced() || readLiveGenerationKey() !== target.generationKey) {
          if (target.epoch === this.epoch) {
            this.discardPending();
          }
          return false;
        }
        if (!this.lastAnnounceLsPublished) {
          const retryAnnounce = announceSharedMediaPending({
            scope: this.scope,
            generationKey: target.generationKey,
            seq: target.seq,
            hasMedia: this.detectHasMedia ? this.detectHasMedia(target.payload) : true,
          });
          this.lastAnnounceLsPublished = retryAnnounce.lsPublished;
        }
        this.scheduleRetry();
        return false;
      } else if (outcome === 'superseded') {
        if (this.hasPending()) {
          this.rerunAfterFlush = true;
        }
      }

      if (!this.rerunAfterFlush) {
        return !this.hasPending();
      }
    }
    return false;
  }
}
