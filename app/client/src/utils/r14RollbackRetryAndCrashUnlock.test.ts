import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import {
  EXTERNAL_RESTORE_STATE_EVENT,
  canPersist,
  getGenerationState,
  initializeStorageBoot,
  isCurrentGenerationAuthoritative,
  isExternalRestoreActive,
  isStaleGenerationFenced,
  reconcileExternalRestoreState,
  resetBootStateForTests,
  setActiveDriverForTests,
  setExternalRestoreActiveForTests,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  PENDING_RESTORE_JOURNAL_KEY,
  RESTORE_LEASE_LS_KEY,
  type PendingRestoreJournal,
} from '../storage/restoreJournal';
import { LS_KEY, saveLocalData } from './storage';

async function withR14Env<T>(
  fn: (env: {
    store: Map<string, string>;
    listeners: Map<string, Array<(e: unknown) => void>>;
    events: Array<{ type: string; detail?: unknown }>;
  }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const listeners = new Map<string, Array<(e: unknown) => void>>();
  const events: Array<{ type: string; detail?: unknown }> = [];
  const g = globalThis as Record<string, unknown>;
  const prevWindow = g.window;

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
    addEventListener: (name: string, cb: (e: unknown) => void) => {
      const list = listeners.get(name) || [];
      list.push(cb);
      listeners.set(name, list);
    },
    dispatchEvent: (ev: { type?: string; detail?: unknown }) => {
      if (ev?.type) {
        events.push({ type: ev.type, detail: ev.detail });
        for (const cb of listeners.get(ev.type) || []) {
          cb(ev);
        }
      }
      return true;
    },
  };

  try {
    return await fn({ store, listeners, events });
  } finally {
    resetBootStateForTests();
    if (prevWindow === undefined) {
      delete g.window;
    } else {
      g.window = prevWindow;
    }
  }
}

test('R14 P1-R13-01: Independent flush pipeline reconciles cleared WAL/lease without effect-cleanup cancellation', async () => {
  await withR14Env(async ({ store, events }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const original = createSeedData();
    original.scratchpad = 'ORIGINAL';
    store.set(LS_KEY, JSON.stringify(original));

    const userEdit = createSeedData();
    userEdit.scratchpad = 'JUST BEFORE';

    // Tab A starts restoring (writes WAL + sets external lock on Tab B)
    const wal: PendingRestoreJournal = {
      status: 'in_progress',
      startedAt: new Date().toISOString(),
      expectedGeneration: 'G1',
      expectedRevision: 1,
      restoreScope: 'full_profile',
      ownerTabId: 'tab_a_restorer',
      localStorageSnapshot: [[LS_KEY, JSON.stringify(original)]],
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

    // Buffered edit is blocked cleanly while WAL/lease are active
    assert.equal(await saveLocalData(userEdit), false);
    assert.equal((JSON.parse(store.get(LS_KEY)!) as typeof original).scratchpad, 'ORIGINAL');

    // Simulate Tab A aborting & rolling back to G1 (clears WAL & lease, broadcasts unlock)
    await driver.delete('journal', PENDING_RESTORE_JOURNAL_KEY);
    store.delete(RESTORE_LEASE_LS_KEY);

    // Stable flush pipeline (not tied to externalRestoreBlocking cleanup) reconciles + flushes!
    let activeGuard = true;
    const stillBlocked = await reconcileExternalRestoreState();
    assert.equal(stillBlocked, false);
    assert.equal(isExternalRestoreActive(), false);
    assert.equal(isStaleGenerationFenced(), false);
    assert.equal(canPersist(), true);
    assert.equal(await isCurrentGenerationAuthoritative(), true);
    assert.equal(activeGuard, true);

    const saved = await saveLocalData(userEdit);
    assert.equal(saved, true);
    assert.equal((JSON.parse(store.get(LS_KEY)!) as typeof original).scratchpad, 'JUST BEFORE');
    assert.ok(
      events.some(
        (e) =>
          e.type === EXTERNAL_RESTORE_STATE_EVENT &&
          (e.detail as { active?: boolean })?.active === false
      )
    );
    activeGuard = false;
  });
});

test('R14 P2-R13-01: Waiting tab unlocks automatically after crashed owner lease expires & Tab C clears WAL', async () => {
  await withR14Env(async ({ store, events }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const original = createSeedData();
    original.scratchpad = 'SAFE G1';
    store.set(LS_KEY, JSON.stringify(original));

    // Cached external restore signal arrives from Tab A, then Tab A crashes without clearing
    setExternalRestoreActiveForTests(true);
    assert.equal(isExternalRestoreActive(), true);

    const crashedWal: PendingRestoreJournal = {
      status: 'in_progress',
      startedAt: new Date(Date.now() - 15_000).toISOString(),
      expectedGeneration: 'G1',
      expectedRevision: 1,
      restoreScope: 'legacy_scholar_data',
      ownerTabId: 'tab_a_crashed',
      heartbeatAt: Date.now() - 15_000,
      localStorageSnapshot: [[LS_KEY, JSON.stringify(original)]],
      storeSnapshots: {
        legacyIdb: { captured: true, present: true, value: original },
        chatThreads: { captured: false },
        overlay: { captured: false },
      },
    };
    await driver.put('journal', PENDING_RESTORE_JOURNAL_KEY, crashedWal);

    // While WAL still exists in DB, reconcileExternalRestoreState MUST stay true (keep lock!)
    assert.equal(await reconcileExternalRestoreState(), true);

    // Tab C boots up cleanly and recovers the crashed WAL -> clears pending_restore
    resetBootStateForTests();
    setActiveDriverForTests(driver);
    const tabCBoot = await initializeStorageBoot();
    assert.equal(tabCBoot.status, 'degraded');
    assert.deepEqual(getGenerationState(), { activeGeneration: 'G1', activeRevision: 1 });
    assert.equal(await driver.get('journal', PENDING_RESTORE_JOURNAL_KEY), null);

    // Waiting Tab B reconciles against authoritative WAL + lease -> unlocks cleanly without reload!
    setExternalRestoreActiveForTests(true);
    const stillActive = await reconcileExternalRestoreState();
    assert.equal(stillActive, false);
    assert.equal(isExternalRestoreActive(), false);
    assert.equal(canPersist(), true);
    assert.ok(
      events.some(
        (e) =>
          e.type === EXTERNAL_RESTORE_STATE_EVENT &&
          (e.detail as { active?: boolean })?.active === false
      )
    );
  });
});
