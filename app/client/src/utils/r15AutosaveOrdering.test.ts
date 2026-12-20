import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import type { ScholarData } from '../types';
import {
  getGenerationState,
  initializeStorageBoot,
  resetBootStateForTests,
  setActiveDriverForTests,
  setExternalRestoreActiveForTests,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  PENDING_RESTORE_JOURNAL_KEY,
  RESTORE_LEASE_LS_KEY,
  RESTORE_RECOVERY_LOCK_NAME,
  type PendingRestoreJournal,
} from '../storage/restoreJournal';
import { ProfileAutosaveCoordinator } from './profileAutosaveCoordinator';
import { LS_KEY, saveLocalDataWithStatus, type SaveLocalDataStatus } from './storage';

async function withMockBrowserEnv<T>(
  fn: (env: {
    store: Map<string, string>;
    setExclusiveLockHeld: (held: boolean) => void;
  }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  let exclusiveLockHeld = false;

  const g = globalThis as Record<string, unknown>;
  const prevWindow = g.window;
  const prevNavigator = g.navigator;

  g.window = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => true,
  };

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      locks: {
        request: async (
          name: string,
          options: { mode?: string; ifAvailable?: boolean },
          cb: (lock: { name: string; mode: string } | null) => Promise<unknown>
        ) => {
          if (
            name === RESTORE_RECOVERY_LOCK_NAME &&
            options?.mode === 'shared' &&
            options?.ifAvailable &&
            exclusiveLockHeld
          ) {
            return cb(null);
          }
          return cb({ name, mode: options?.mode || 'exclusive' });
        },
      },
    },
  });

  try {
    return await fn({
      store,
      setExclusiveLockHeld: (held: boolean) => {
        exclusiveLockHeld = held;
      },
    });
  } finally {
    resetBootStateForTests();
    if (prevWindow === undefined) {
      delete g.window;
    } else {
      g.window = prevWindow;
    }
    if (prevNavigator === undefined) {
      delete g.navigator;
    } else {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: prevNavigator,
      });
    }
  }
}

function makeProfile(scratchpad: string): ScholarData {
  const d = createSeedData();
  d.scratchpad = scratchpad;
  return d;
}

test('R15 P1-R14-01: Newer edit supersedes blocked pending edit so delayed retry never overwrites newer durable state', async () => {
  await withMockBrowserEnv(async ({ store, setExclusiveLockHeld }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const original = makeProfile('ORIGINAL');
    store.set(LS_KEY, JSON.stringify(original));

    const pendingTransitions: boolean[] = [];
    const coordinator = new ProfileAutosaveCoordinator({
      debounceMs: 20,
      onPendingChange: (p) => pendingTransitions.push(p),
    });

    // Step 1: Tab C holds exclusive boot recovery Web Lock while Tab B enters FIRST EDIT ("Results")
    setExclusiveLockHeld(true);
    const rev1 = coordinator.recordEdit(makeProfile('Results'), { immediate: true });
    assert.equal(rev1, 1);
    await coordinator.flush({ reconcileFirst: false });

    // FIRST EDIT was blocked by lock contention -> buffered as pending retry, storage still ORIGINAL
    assert.equal(coordinator.getState().pendingRetry, true);
    assert.equal(coordinator.getState().persistedEditRevision, 0);
    assert.equal((JSON.parse(store.get(LS_KEY)!) as ScholarData).scratchpad, 'ORIGINAL');

    // Step 2: Tab C releases exclusive Web Lock; Tab B enters SECOND EDIT ("Results!")
    setExclusiveLockHeld(false);
    const rev2 = coordinator.recordEdit(makeProfile('Results!'), { immediate: true });
    assert.equal(rev2, 2);
    await coordinator.flush({ reconcileFirst: false });

    // SECOND EDIT saved cleanly and cleared pendingRetry
    assert.equal(coordinator.getState().persistedEditRevision, 2);
    assert.equal(coordinator.getState().pendingRetry, false);
    assert.equal(coordinator.hasPendingUnsavedEdit(), false);
    assert.equal((JSON.parse(store.get(LS_KEY)!) as ScholarData).scratchpad, 'Results!');

    // Step 3: Simulate delayed 250ms reconciliation poll firing afterwards — must NEVER overwrite with "Results"
    await coordinator.flush({ reconcileFirst: true });
    assert.equal((JSON.parse(store.get(LS_KEY)!) as ScholarData).scratchpad, 'Results!');
    assert.deepEqual(pendingTransitions, [true, false]);

    coordinator.dispose();
  });
});

test('R15 P1-R14-01: Delayed in-flight older save aborts via pre-commit revision check when newer edit arrives', async () => {
  const committedScratchpads: string[] = [];
  let releaseFirstSaveGate!: () => void;
  const firstSaveGate = new Promise<void>((resolve) => {
    releaseFirstSaveGate = resolve;
  });
  let callIndex = 0;

  const coordinator = new ProfileAutosaveCoordinator({
    debounceMs: 5,
    canPersist: () => true,
    isStaleGenerationFenced: () => false,
    getGenerationKey: () => 'G1:1',
    reconcileExternalRestoreState: async () => false,
    isCurrentGenerationAuthoritative: async () => true,
    saveWithStatus: async (data, options): Promise<SaveLocalDataStatus> => {
      callIndex += 1;
      const myCall = callIndex;
      if (myCall === 1) {
        // Pause first save right before storage mutation (simulating slow async authority check)
        await firstSaveGate;
      }
      if (options?.isSuperseded?.()) {
        return 'superseded';
      }
      committedScratchpads.push(data.scratchpad);
      return 'saved';
    },
  });

  // Start flushing rev 1 ("Results")
  coordinator.recordEdit(makeProfile('Results'), { immediate: true });

  // While rev 1 is paused mid-flight, user types "!" -> rev 2 ("Results!")
  coordinator.recordEdit(makeProfile('Results!'), { immediate: true });

  // Release rev 1's gate -> rev 1 must detect supersession before touching storage and rev 2 must commit!
  releaseFirstSaveGate();
  await coordinator.flush({ reconcileFirst: false });

  assert.deepEqual(committedScratchpads, ['Results!']);
  assert.equal(coordinator.getState().latestEditRevision, 2);
  assert.equal(coordinator.getState().persistedEditRevision, 2);
  assert.equal(coordinator.getState().pendingRetry, false);

  coordinator.dispose();
});

test('R15 P1-R14-01: Serialized saves guarantee newer edit commits AFTER an already-writing older edit finishes', async () => {
  const commitOrder: string[] = [];
  let finishRev1Write!: () => void;
  const rev1WriteBarrier = new Promise<void>((resolve) => {
    finishRev1Write = resolve;
  });
  let startedRev1 = false;

  const coordinator = new ProfileAutosaveCoordinator({
    debounceMs: 5,
    canPersist: () => true,
    isStaleGenerationFenced: () => false,
    getGenerationKey: () => 'G1:1',
    reconcileExternalRestoreState: async () => false,
    isCurrentGenerationAuthoritative: async () => true,
    saveWithStatus: async (data, options): Promise<SaveLocalDataStatus> => {
      if (options?.isSuperseded?.()) return 'superseded';
      if (data.scratchpad === 'FIRST' && !startedRev1) {
        startedRev1 = true;
        // Already inside storage write when SECOND arrives
        await rev1WriteBarrier;
        commitOrder.push('FIRST');
        return 'saved';
      }
      commitOrder.push(data.scratchpad);
      return 'saved';
    },
  });

  // Rev 1 begins actual write
  coordinator.recordEdit(makeProfile('FIRST'), { immediate: true });
  await Promise.resolve();

  // Rev 2 arrives AFTER Rev 1 already passed isSuperseded() and entered storage write
  coordinator.recordEdit(makeProfile('SECOND'), { immediate: true });

  // Release Rev 1 write -> Rev 2 MUST wait and commit strictly AFTER Rev 1!
  finishRev1Write();
  await coordinator.flush({ reconcileFirst: false });

  assert.deepEqual(commitOrder, ['FIRST', 'SECOND']);
  assert.equal(coordinator.getState().persistedEditRevision, 2);
  assert.equal(coordinator.getState().pendingRetry, false);

  coordinator.dispose();
});

test('R15: Generation switch (G1 -> G2) invalidates stale G1 pending and in-flight edits', async () => {
  const committed: string[] = [];
  let currentGen = 'G1:1';
  let releaseG1Gate!: () => void;
  const g1Gate = new Promise<void>((resolve) => {
    releaseG1Gate = resolve;
  });

  const coordinator = new ProfileAutosaveCoordinator({
    debounceMs: 5,
    canPersist: () => true,
    isStaleGenerationFenced: () => false,
    getGenerationKey: () => currentGen,
    reconcileExternalRestoreState: async () => false,
    isCurrentGenerationAuthoritative: async () => true,
    saveWithStatus: async (data, options): Promise<SaveLocalDataStatus> => {
      if (data.scratchpad === 'STALE G1') {
        await g1Gate;
      }
      if (options?.isSuperseded?.()) {
        return 'superseded';
      }
      committed.push(`${currentGen}:${data.scratchpad}`);
      return 'saved';
    },
  });

  coordinator.recordEdit(makeProfile('STALE G1'), { immediate: true });
  await Promise.resolve();

  // Tab A commits G2 and Tab B rehydrates G2
  currentGen = 'G2:2';
  coordinator.resetForGenerationChange('G2:2');

  // Even when the stalled G1 write resumes AFTER G2 is hydrated, epoch mismatch aborts it!
  releaseG1Gate();
  await coordinator.flush({ reconcileFirst: true });

  assert.deepEqual(committed, []);

  // Subsequent edit in G2 saves cleanly with fresh monotonic rev 1 in G2
  const g2Rev = coordinator.recordEdit(makeProfile('FRESH G2'), { immediate: true });
  assert.equal(g2Rev, 1);
  await coordinator.flush({ reconcileFirst: false });
  assert.deepEqual(committed, ['G2:2:FRESH G2']);

  coordinator.dispose();
});

test('R15: Rollback recovery (P1-R13-01) preserves pre-lock edit via coordinator flush', async () => {
  await withMockBrowserEnv(async ({ store }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    store.set(LS_KEY, JSON.stringify(makeProfile('ORIGINAL')));

    const coordinator = new ProfileAutosaveCoordinator({ debounceMs: 20 });

    // Tab A starts restoring (WAL + external LS lease)
    const wal: PendingRestoreJournal = {
      status: 'in_progress',
      startedAt: new Date().toISOString(),
      expectedGeneration: getGenerationState().activeGeneration,
      expectedRevision: getGenerationState().activeRevision,
      restoreScope: 'full_profile',
      ownerTabId: 'tab_a_restorer',
      localStorageSnapshot: [[LS_KEY, store.get(LS_KEY)!]],
    };
    await driver.put('journal', PENDING_RESTORE_JOURNAL_KEY, wal);
    store.set(
      RESTORE_LEASE_LS_KEY,
      JSON.stringify({
        ownerTabId: 'tab_a_restorer',
        updatedAt: Date.now(),
        expiresAt: Date.now() + 5000,
      })
    );
    setExternalRestoreActiveForTests(true);

    // Pre-lock edit recorded while blocked -> buffered cleanly
    coordinator.recordEdit(makeProfile('JUST BEFORE'));
    assert.equal(coordinator.getState().pendingRetry, true);
    assert.equal((JSON.parse(store.get(LS_KEY)!) as ScholarData).scratchpad, 'ORIGINAL');

    // Tab A aborts and rolls back to G1
    await driver.delete('journal', PENDING_RESTORE_JOURNAL_KEY);
    store.delete(RESTORE_LEASE_LS_KEY);

    // Reconciling flush commits JUST BEFORE cleanly
    await coordinator.flush({ reconcileFirst: true });
    assert.equal(coordinator.getState().pendingRetry, false);
    assert.equal((JSON.parse(store.get(LS_KEY)!) as ScholarData).scratchpad, 'JUST BEFORE');

    // Also verify saveLocalDataWithStatus directly honours isSuperseded
    const skipped = await saveLocalDataWithStatus(makeProfile('NEVER'), {
      isSuperseded: () => true,
    });
    assert.equal(skipped, 'superseded');
    assert.equal((JSON.parse(store.get(LS_KEY)!) as ScholarData).scratchpad, 'JUST BEFORE');

    coordinator.dispose();
  });
});
