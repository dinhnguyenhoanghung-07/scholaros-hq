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
  MEDIA_SYNC_CHANNEL_NAME,
  MEDIA_SYNC_COMPLETED_IDB_STORE,
  MEDIA_SYNC_IDB_NAME,
  MEDIA_SYNC_IDB_STORE,
  MEDIA_SYNC_STATE_LS_KEY,
  announceSharedMediaPending,
  getMediaSyncPersistenceStatus,
  initMediaSyncCoordination,
  markSharedMediaCommitted,
} from '../storage/mediaSyncState';
import { getCurrentTabId } from '../storage/restoreJournal';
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

function createMockCacheStorage() {
  const entries = new Map<string, string>();
  const normKey = (reqOrUrl: RequestInfo | URL): string => {
    const raw = typeof reqOrUrl === 'string' ? reqOrUrl : reqOrUrl instanceof URL ? reqOrUrl.href : reqOrUrl.url;
    try {
      return new URL(raw, 'http://127.0.0.1').pathname;
    } catch {
      return raw;
    }
  };
  const cache = {
    match: async (req: RequestInfo | URL) => {
      const k = normKey(req);
      if (!entries.has(k)) return undefined;
      return new Response(entries.get(k)!, { headers: { 'Content-Type': 'application/json' } });
    },
    put: async (req: RequestInfo | URL, res: Response) => {
      entries.set(normKey(req), await res.text());
    },
    delete: async (req: RequestInfo | URL) => {
      return entries.delete(normKey(req));
    },
    keys: async () => Array.from(entries.keys()).map((k) => new Request(`http://127.0.0.1${k}`)),
  };
  return {
    entries,
    storage: {
      open: async () => cache,
    },
  };
}

async function withR21Env<T>(
  options: {
    sharedCache?: ReturnType<typeof createMockCacheStorage>;
    useCache?: boolean;
  },
  fn: (env: {
    store: Map<string, string>;
    pendingMarkers: Map<string, unknown>;
    completedMarkers: Map<string, unknown>;
    cacheEntries: Map<string, string>;
    setQuotaExceeded: (enabled: boolean) => void;
    setStallIdbMarkers: (enabled: boolean) => void;
    setAbortNextCleanupCount: (count: number) => void;
    setOtherLockHeld: (name: string, held: boolean) => void;
    dispatchWindowEvent: (type: string, ev: Record<string, unknown>) => void;
  }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const pendingMarkers = new Map<string, unknown>();
  const completedMarkers = new Map<string, unknown>();
  const heldOtherLocks = new Set<string>();
  const listeners = new Map<string, Array<(e: unknown) => void>>();
  const cacheMock = options.useCache === false ? null : options.sharedCache ?? createMockCacheStorage();
  let quotaExceeded = false;
  let stallIdbMarkers = false;
  let abortNextCleanupCount = 0;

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
          const isMarkerTx = isMediaSyncDb;
          let pendingOps = 0;
          let completed = false;
          let aborted = false;

          const maybeFinish = () => {
            if (completed || aborted) return;
            if (pendingOps === 0) {
              completed = true;
              queueMicrotask(() => {
                if (aborted) return;
                tx.oncomplete?.();
              });
            }
          };

          const triggerAbort = () => {
            if (aborted || completed) return;
            aborted = true;
            queueMicrotask(() => {
              tx.onabort?.();
            });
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
                  if (isMarkerTx && stallIdbMarkers) {
                    return req;
                  }
                  queueMicrotask(() => {
                    if (aborted) return;
                    req.result = bucket && bucket.has(key) ? bucket.get(key) : undefined;
                    req.onsuccess?.();
                    pendingOps -= 1;
                    maybeFinish();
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
                    if (aborted) return;
                    req.result = bucket ? Array.from(bucket.values()) : [];
                    req.onsuccess?.();
                    pendingOps -= 1;
                    maybeFinish();
                  });
                  return req;
                },
                put: (value: unknown, key: string) => {
                  pendingOps += 1;
                  if (isMarkerTx && stallIdbMarkers) {
                    return;
                  }
                  queueMicrotask(() => {
                    if (aborted) return;
                    if (bucket) bucket.set(key, value);
                    pendingOps -= 1;
                    maybeFinish();
                  });
                },
                delete: (key: string) => {
                  pendingOps += 1;
                  if (targetStore === MEDIA_SYNC_IDB_STORE && abortNextCleanupCount > 0) {
                    abortNextCleanupCount -= 1;
                    triggerAbort();
                    return;
                  }
                  queueMicrotask(() => {
                    if (aborted) return;
                    if (bucket) bucket.delete(key);
                    pendingOps -= 1;
                    maybeFinish();
                  });
                },
                clear: () => {
                  pendingOps += 1;
                  queueMicrotask(() => {
                    if (aborted) return;
                    if (bucket) bucket.clear();
                    pendingOps -= 1;
                    maybeFinish();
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
    ...(cacheMock ? { caches: cacheMock.storage } : {}),
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        if (quotaExceeded) {
          const err = new Error('QuotaExceededError');
          err.name = 'QuotaExceededError';
          throw err;
        }
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
    addEventListener: (type: string, cb: (e: unknown) => void) => {
      const list = listeners.get(type) || [];
      list.push(cb);
      listeners.set(type, list);
    },
    removeEventListener: (type: string, cb: (e: unknown) => void) => {
      const list = listeners.get(type) || [];
      listeners.set(
        type,
        list.filter((fn) => fn !== cb)
      );
    },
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
      completedMarkers,
      cacheEntries: cacheMock ? cacheMock.entries : new Map(),
      setQuotaExceeded: (enabled) => {
        quotaExceeded = enabled;
      },
      setStallIdbMarkers: (enabled) => {
        stallIdbMarkers = enabled;
      },
      setAbortNextCleanupCount: (count) => {
        abortNextCleanupCount = count;
      },
      setOtherLockHeld: (name, held) => {
        if (held) heldOtherLocks.add(name);
        else heldOtherLocks.delete(name);
      },
      dispatchWindowEvent: (type, ev) => {
        for (const cb of listeners.get(type) || []) cb(ev);
      },
    });
  } finally {
    resetTutorOverlayCacheForTests();
    resetChatPersistStateForTests();
    resetBootStateForTests();
    if (prevWindow === undefined) delete g.window;
    else g.window = prevWindow;
    if (prevNavigator === undefined) delete g.navigator;
    else {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: prevNavigator,
      });
    }
  }
}

test('R21 P1-R20-01: Cache Storage WAL survives solo writer crash while IDB pending_markers is stalled and localStorage is full', async () => {
  const sharedCache = createMockCacheStorage();
  let crashCacheSnapshot = new Map<string, string>();
  await withR21Env({ sharedCache }, async ({ setQuotaExceeded, setStallIdbMarkers }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    setQuotaExceeded(true);
    setStallIdbMarkers(true);

    announceSharedMediaPending({
      scope: 'chat',
      generationKey: 'G1:1',
      seq: 1,
      hasMedia: true,
    });
    await sleep(30);

    assert.equal(
      sharedCache.entries.size,
      1,
      'Orthogonal Cache Storage WAL must hold durable pending entry while LS is full and IDB is stalled'
    );
    assert.equal(getMediaSyncPersistenceStatus().state, 'pending');
    // Snapshot bytes as they exist at abrupt tab close (finally cleanup simulates graceful teardown)
    crashCacheSnapshot = new Map(sharedCache.entries);
  });

  // Simulate reopened solo tab in same browser context (fresh tabId, fresh IDB + empty LS, only crashed Cache Storage survives)
  const reopenedCache = createMockCacheStorage();
  for (const [, v] of crashCacheSnapshot.entries()) {
    const parsed = JSON.parse(v) as Record<string, unknown>;
    assert.equal(parsed.hasMedia, true);
    assert.equal(parsed.generationKey, 'G1:1');
    assert.equal(parsed.seq, 1);
    const crashedEntry = { ...parsed, tabId: 'tab_solo_crashed_before_reopen' };
    reopenedCache.entries.set(
      `/__scholaros_media_sync__/pending/${encodeURIComponent('tab_solo_crashed_before_reopen:chat')}`,
      JSON.stringify(crashedEntry)
    );
  }
  await withR21Env({ sharedCache: reopenedCache }, async ({ store }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    store.set(
      MEDIA_SYNC_STATE_LS_KEY,
      JSON.stringify({ generationKey: 'G1:1', committedRevision: 1, pending: {} })
    );

    // Wait past lock grace window so reopened tab classifies solo crashed writer as dead
    await sleep(380);
    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /đóng đột ngột|chưa kịp lưu hoàn tất/i
    );
  });
});

test('R21 P1-R20-01: All 3 durable backends unavailable sets unconfirmed state and arms beforeunload guard', async () => {
  await withR21Env({ useCache: false }, async ({ setQuotaExceeded, setStallIdbMarkers, dispatchWindowEvent }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    setQuotaExceeded(true);
    setStallIdbMarkers(true);

    announceSharedMediaPending({
      scope: 'overlay',
      generationKey: 'G1:1',
      seq: 1,
      hasMedia: true,
    });
    await sleep(20);

    assert.equal(getMediaSyncPersistenceStatus().state, 'unconfirmed');
    assert.equal(getMediaSyncPersistenceStatus().unconfirmedCount, 1);

    let prevented = false;
    const ev = {
      preventDefault: () => {
        prevented = true;
      },
      returnValue: undefined as unknown,
    };
    dispatchWindowEvent('beforeunload', ev);
    assert.equal(prevented, true, 'beforeunload MUST warn user while durable marker is unconfirmed');
  });
});

test('R21 P1-R20-02 Repro A: Atomic completed_markers prevents delayed media-pending from resurrecting obsolete marker', async () => {
  const sharedCache = createMockCacheStorage();
  await withR21Env({ sharedCache }, async ({ store, pendingMarkers, completedMarkers }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();
    initMediaSyncCoordination();

    store.set(
      MEDIA_SYNC_STATE_LS_KEY,
      JSON.stringify({ generationKey: 'G1:1', committedRevision: 1, pending: {} })
    );

    const remoteCh = new BroadcastChannel(MEDIA_SYNC_CHANNEL_NAME);
    if (typeof (remoteCh as unknown as { unref?: () => void }).unref === 'function') {
      (remoteCh as unknown as { unref: () => void }).unref();
    }
    try {
      // Writer commits seq=1 first (media-committed arrives before delayed media-pending)
      remoteCh.postMessage({
        type: 'media-committed',
        tabId: 'remote_writer_delayed',
        scope: 'overlay',
        generationKey: 'G1:1',
        seq: 1,
      });
      await sleep(30);
      assert.equal(completedMarkers.has('remote_writer_delayed:overlay'), true);

      // Delayed observer processes obsolete media-pending seq=1 after commit
      remoteCh.postMessage({
        type: 'media-pending',
        lsPublished: false,
        entry: {
          tabId: 'remote_writer_delayed',
          scope: 'overlay',
          generationKey: 'G1:1',
          seq: 1,
          hasMedia: true,
          startedAt: Date.now() - 5000,
          heartbeatAt: Date.now() - 5000,
        },
      });
      await sleep(40);

      assert.equal(pendingMarkers.size, 0, 'IDB pending_markers must not resurrect completed seq=1');
      const cachePending = Array.from(sharedCache.entries.keys()).filter((k) =>
        k.includes('/pending/')
      );
      assert.equal(cachePending.length, 0, 'Cache Storage pending must not resurrect completed seq=1');

      const payload = await buildFullScholarOSBackupPayloadAsync(createSeedData());
      assert.equal(payload.backupMode, 'full');
    } finally {
      remoteCh.close();
    }
  });
});

test('R21 P1-R20-02 Repro B: Single cleanup tx abort automatically retries for both chat and overlay before export', async () => {
  await withR21Env({}, async ({ store, pendingMarkers, completedMarkers, setAbortNextCleanupCount }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    store.set(
      MEDIA_SYNC_STATE_LS_KEY,
      JSON.stringify({ generationKey: 'G1:1', committedRevision: 1, pending: {} })
    );

    const myTabId = getCurrentTabId();

    for (const scope of ['chat', 'overlay'] as const) {
      announceSharedMediaPending({
        scope,
        generationKey: 'G1:1',
        seq: 1,
        hasMedia: true,
      });
      await sleep(25);
      assert.equal(pendingMarkers.has(`${myTabId}:${scope}`), true);

      setAbortNextCleanupCount(1);
      markSharedMediaCommitted({
        scope,
        generationKey: 'G1:1',
        seq: 1,
      });

      await sleep(160);
      assert.equal(
        pendingMarkers.has(`${myTabId}:${scope}`),
        false,
        `Automatic retry must remove ${scope} pending marker after single tx abort`
      );
      assert.equal(completedMarkers.has(`${myTabId}:${scope}`), true);
    }

    const payload = await buildFullScholarOSBackupPayloadAsync(createSeedData());
    assert.equal(payload.backupMode, 'full');
  });
});

test('R21 P1-R20-02: Completed watermark reconciles stale marker while genuine un-committed crash stays fail-closed', async () => {
  await withR21Env({}, async ({ store, pendingMarkers, completedMarkers }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    store.set(
      MEDIA_SYNC_STATE_LS_KEY,
      JSON.stringify({ generationKey: 'G1:1', committedRevision: 1, pending: {} })
    );

    // 1. Stale marker (seq=2) proven completed by watermark (maxCommittedSeq=2) -> pruned cleanly
    pendingMarkers.set('tab_old:chat', {
      tabId: 'tab_old',
      scope: 'chat',
      generationKey: 'G1:1',
      seq: 2,
      hasMedia: true,
      startedAt: Date.now() - 10_000,
      heartbeatAt: Date.now() - 10_000,
    });
    completedMarkers.set('tab_old:chat', {
      tabId: 'tab_old',
      scope: 'chat',
      generationKey: 'G1:1',
      maxCommittedSeq: 2,
      updatedAt: Date.now() - 9_000,
    });

    const okPayload = await buildFullScholarOSBackupPayloadAsync(createSeedData());
    assert.equal(okPayload.backupMode, 'full');
    assert.equal(pendingMarkers.has('tab_old:chat'), false);

    // 2. Genuine crashed writer (seq=3 > maxCommittedSeq=2) -> MUST stay fail-closed!
    pendingMarkers.set('tab_old:chat', {
      tabId: 'tab_old',
      scope: 'chat',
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
  });
});
