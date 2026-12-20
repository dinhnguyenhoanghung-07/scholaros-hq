import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import {
  initializeStorageBoot,
  resetBootStateForTests,
  setActiveDriverForTests,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  MEDIA_SYNC_COMPLETED_IDB_STORE,
  MEDIA_SYNC_IDB_NAME,
  MEDIA_SYNC_IDB_STORE,
  MEDIA_SYNC_STATE_LS_KEY,
  announceSharedMediaPending,
  markSharedMediaCommitted,
  resetSharedMediaSyncStateForGeneration,
} from '../storage/mediaSyncState';
import { buildFullScholarOSBackupPayloadAsync } from './backupStorage';
import { resetChatPersistStateForTests } from './chatStorage';
import {
  CHAT_THREADS_IDB_STORE,
  OVERLAY_IDB_STORE,
  resetTutorOverlayCacheForTests,
} from './tutorOverlayStore';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withR20Env<T>(
  fn: (env: {
    store: Map<string, string>;
    pendingMarkers: Map<string, unknown>;
    setQuotaExceeded: (enabled: boolean) => void;
    setOtherLockHeld: (lockName: string, held: boolean) => void;
  }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const pendingMarkers = new Map<string, unknown>();
  const completedMarkers = new Map<string, unknown>();
  const heldOtherLocks = new Set<string>();
  let quotaExceeded = false;

  const g = globalThis as Record<string, unknown>;
  const prevWindow = g.window;
  const prevNavigator = g.navigator;

  const bucketFor = (name: string): Map<string, unknown> | null => {
    if (name === MEDIA_SYNC_IDB_STORE) return pendingMarkers;
    if (name === MEDIA_SYNC_COMPLETED_IDB_STORE) return completedMarkers;
    return null;
  };

  const mockIndexedDB = {
    open: (dbName: string) => {
      const isMediaSyncDb = dbName === MEDIA_SYNC_IDB_NAME;
      const db = {
        objectStoreNames: {
          contains: (name: string) =>
            isMediaSyncDb
              ? name === MEDIA_SYNC_IDB_STORE || name === MEDIA_SYNC_COMPLETED_IDB_STORE
              : name === CHAT_THREADS_IDB_STORE || name === OVERLAY_IDB_STORE,
        },
        createObjectStore: () => undefined,
        close: () => undefined,
        transaction: (storeNames: string | string[]) => {
          const names = Array.isArray(storeNames) ? storeNames : [storeNames];
          let pendingOps = 0;
          let completedQueued = false;
          const maybeComplete = () => {
            if (completedQueued) return;
            if (pendingOps === 0) {
              completedQueued = true;
              queueMicrotask(() => {
                tx.oncomplete?.();
              });
            }
          };
          const tx = {
            error: null as { message: string } | null,
            oncomplete: null as (() => void) | null,
            onerror: null as (() => void) | null,
            onabort: null as (() => void) | null,
            objectStore: (requestedName: string) => {
              const targetStore = requestedName || names[0];
              const bucket = bucketFor(targetStore);
              return {
                get: (key: string) => {
                  pendingOps += 1;
                  const req = {
                    result: undefined as unknown,
                    error: null,
                    onsuccess: null as (() => void) | null,
                    onerror: null as (() => void) | null,
                  };
                  queueMicrotask(() => {
                    req.result = bucket && bucket.has(key) ? bucket.get(key) : undefined;
                    req.onsuccess?.();
                    pendingOps -= 1;
                    maybeComplete();
                  });
                  return req;
                },
                getAll: () => {
                  pendingOps += 1;
                  const req = {
                    result: [] as unknown[],
                    error: null,
                    onsuccess: null as (() => void) | null,
                    onerror: null as (() => void) | null,
                  };
                  queueMicrotask(() => {
                    req.result = bucket ? Array.from(bucket.values()) : [];
                    req.onsuccess?.();
                    pendingOps -= 1;
                    maybeComplete();
                  });
                  return req;
                },
                put: (value: unknown, key: string) => {
                  pendingOps += 1;
                  queueMicrotask(() => {
                    if (bucket) bucket.set(key, value);
                    pendingOps -= 1;
                    maybeComplete();
                  });
                },
                delete: (key: string) => {
                  pendingOps += 1;
                  queueMicrotask(() => {
                    if (bucket) bucket.delete(key);
                    pendingOps -= 1;
                    maybeComplete();
                  });
                },
                clear: () => {
                  pendingOps += 1;
                  queueMicrotask(() => {
                    if (bucket) bucket.clear();
                    pendingOps -= 1;
                    maybeComplete();
                  });
                },
              };
            },
          };
          return tx;
        },
      };
      const openReq = {
        result: db,
        onupgradeneeded: null as (() => void) | null,
        onsuccess: null as (() => void) | null,
        onerror: null as (() => void) | null,
      };
      queueMicrotask(() => {
        openReq.onupgradeneeded?.();
        openReq.onsuccess?.();
      });
      return openReq;
    },
  };

  g.window = {
    indexedDB: mockIndexedDB,
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        if (quotaExceeded) {
          const err = new Error('QuotaExceededError: localStorage is full');
          err.name = 'QuotaExceededError';
          throw err;
        }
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
          if (options?.ifAvailable && heldOtherLocks.has(name)) {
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
      pendingMarkers,
      setQuotaExceeded: (enabled) => {
        quotaExceeded = enabled;
      },
      setOtherLockHeld: (lockName, held) => {
        if (held) heldOtherLocks.add(lockName);
        else heldOtherLocks.delete(lockName);
      },
    });
  } finally {
    resetTutorOverlayCacheForTests();
    resetChatPersistStateForTests();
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

test('R20 P2-R19-01: Malformed hasMedia (missing, null, string) fails closed via coordination_unavailable in both LS and IDB', async () => {
  const base = {
    tabId: 'tab_malformed',
    scope: 'chat',
    generationKey: 'G1:1',
    seq: 1,
    startedAt: Date.now() - 10_000,
    heartbeatAt: Date.now() - 10_000,
  };

  for (const variant of [
    { ...base }, // missing hasMedia
    { ...base, hasMedia: null },
    { ...base, hasMedia: 'true' },
  ]) {
    await withR20Env(async ({ store }) => {
      const driver = new MemoryStorageDriver();
      setActiveDriverForTests(driver);
      await initializeStorageBoot();

      store.set(
        MEDIA_SYNC_STATE_LS_KEY,
        JSON.stringify({
          generationKey: 'G1:1',
          committedRevision: 1,
          pending: { 'tab_malformed:chat': variant },
        })
      );

      await assert.rejects(
        () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
        /Không thể xác minh trạng thái đồng bộ/i
      );
      assert.ok(store.get(MEDIA_SYNC_STATE_LS_KEY)?.includes('tab_malformed'), 'Malformed LS marker must not be pruned');
    });

    await withR20Env(async ({ store, pendingMarkers }) => {
      const driver = new MemoryStorageDriver();
      setActiveDriverForTests(driver);
      await initializeStorageBoot();

      store.set(
        MEDIA_SYNC_STATE_LS_KEY,
        JSON.stringify({ generationKey: 'G1:1', committedRevision: 1, pending: {} })
      );
      pendingMarkers.set('tab_malformed:chat', variant);

      await assert.rejects(
        () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
        /Không thể xác minh trạng thái đồng bộ/i
      );
      assert.equal(pendingMarkers.has('tab_malformed:chat'), true, 'Malformed IDB marker must not be pruned');
    });
  }
});

test('R20 P1-R19-01 Repro A: Crashed writer marker in IDB blocks full export after direct observer reload with empty LS and empty memory mirror', async () => {
  await withR20Env(async ({ store, pendingMarkers }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    // Observer reloaded after quota freed: LS is empty, in-memory observedRemotePending is empty,
    // only durable scholaros_media_sync_db/pending_markers retains the crashed writer's marker.
    store.set(
      MEDIA_SYNC_STATE_LS_KEY,
      JSON.stringify({ generationKey: 'G1:1', committedRevision: 2, pending: {} })
    );
    pendingMarkers.set('tab_crashed_a:overlay', {
      tabId: 'tab_crashed_a',
      scope: 'overlay',
      generationKey: 'G1:1',
      seq: 3,
      hasMedia: true,
      startedAt: Date.now() - 10_000,
      heartbeatAt: Date.now() - 10_000,
    });

    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /đóng đột ngột|chưa kịp lưu hoàn tất/i
    );
    assert.equal(pendingMarkers.has('tab_crashed_a:overlay'), true);
    assert.ok(store.get(MEDIA_SYNC_STATE_LS_KEY)?.includes('tab_crashed_a'));
  });
});

test('R20 P1-R19-01 Repro B: Newly opened tab while localStorage quota remains full blocks export from durable IDB crash marker', async () => {
  await withR20Env(async ({ store, pendingMarkers, setQuotaExceeded }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    store.set(
      MEDIA_SYNC_STATE_LS_KEY,
      JSON.stringify({ generationKey: 'G1:1', committedRevision: 1, pending: {} })
    );
    setQuotaExceeded(true);

    pendingMarkers.set('tab_crashed_b:chat', {
      tabId: 'tab_crashed_b',
      scope: 'chat',
      generationKey: 'G1:1',
      seq: 1,
      hasMedia: true,
      startedAt: Date.now() - 10_000,
      heartbeatAt: Date.now() - 10_000,
    });

    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /đóng đột ngột|chưa kịp lưu hoàn tất/i
    );
    assert.equal(pendingMarkers.has('tab_crashed_b:chat'), true);
  });
});

test('R20 P1-R19-01: IDB marker cleanup on commit, dead non-media pruning, and generation reset work cleanly', async () => {
  await withR20Env(async ({ store, pendingMarkers }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    store.set(
      MEDIA_SYNC_STATE_LS_KEY,
      JSON.stringify({ generationKey: 'G1:1', committedRevision: 1, pending: {} })
    );

    // 1. Normal announce -> commit deletes durable IDB marker and allows full export
    announceSharedMediaPending({
      scope: 'chat',
      generationKey: 'G1:1',
      seq: 1,
      hasMedia: true,
    });
    await sleep(25);
    assert.equal(pendingMarkers.size, 1);

    markSharedMediaCommitted({
      scope: 'chat',
      generationKey: 'G1:1',
      seq: 1,
    });
    await sleep(25);
    assert.equal(pendingMarkers.size, 0);

    const payload1 = await buildFullScholarOSBackupPayloadAsync(createSeedData());
    assert.equal(payload1.backupMode, 'full');

    // 2. Dead non-media entry in IDB is pruned cleanly
    pendingMarkers.set('tab_dead_non_media:chat', {
      tabId: 'tab_dead_non_media',
      scope: 'chat',
      generationKey: 'G1:1',
      seq: 1,
      hasMedia: false,
      startedAt: Date.now() - 10_000,
      heartbeatAt: Date.now() - 10_000,
    });
    const payload2 = await buildFullScholarOSBackupPayloadAsync(createSeedData());
    assert.equal(payload2.backupMode, 'full');
    assert.equal(pendingMarkers.has('tab_dead_non_media:chat'), false);

    // 3. Authoritative generation reset clears obsolete G1 markers from IDB
    pendingMarkers.set('tab_crashed_g1:overlay', {
      tabId: 'tab_crashed_g1',
      scope: 'overlay',
      generationKey: 'G1:1',
      seq: 2,
      hasMedia: true,
      startedAt: Date.now() - 10_000,
      heartbeatAt: Date.now() - 10_000,
    });
    resetSharedMediaSyncStateForGeneration('G2:2');
    await sleep(25);
    assert.equal(pendingMarkers.size, 0);
  });
});
