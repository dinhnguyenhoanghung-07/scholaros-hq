import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import type { ChatThread, ScholarData } from '../types';
import {
  EXTERNAL_RESTORE_STATE_EVENT,
  canPersist,
  getGenerationState,
  initializeStorageBoot,
  markGenerationHydrated,
  resetBootStateForTests,
  setActiveDriverForTests,
  setExternalRestoreActiveForTests,
  syncGenerationState,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  PENDING_RESTORE_JOURNAL_KEY,
  RESTORE_LEASE_LS_KEY,
  RESTORE_RECOVERY_LOCK_NAME,
  type PendingRestoreJournal,
} from '../storage/restoreJournal';
import {
  CHAT_THREADS_IDB_STORE,
  OVERLAY_IDB_STORE,
  hasPendingTutorOverlayPersist,
  resetTutorOverlayCacheForTests,
  updateTutorOverlayThread,
  type OverlayMap,
} from './tutorOverlayStore';
import {
  hasPendingChatThreadsPersist,
  resetChatPersistStateForTests,
  saveChatThreads,
} from './chatStorage';
import { ProfileAutosaveCoordinator } from './profileAutosaveCoordinator';
import { LS_KEY } from './storage';
import { makeValidTestPngDataUrl } from './testPngFixture';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeProfile(scratchpad: string): ScholarData {
  const d = createSeedData();
  d.scratchpad = scratchpad;
  return d;
}

interface MockChatIdbState {
  chatThreads: ChatThread[] | null;
  overlay: OverlayMap | null;
  chatPutCount: number;
  overlayPutCount: number;
  failNextChatWrite: boolean;
  failNextOverlayWrite: boolean;
}

async function withR16BrowserEnv<T>(
  fn: (env: {
    store: Map<string, string>;
    idb: MockChatIdbState;
    setExclusiveLockHeld: (held: boolean) => void;
    dispatch: (type: string, detail?: unknown) => void;
  }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const listeners = new Map<string, Array<(e: unknown) => void>>();
  let exclusiveLockHeld = false;
  const idb: MockChatIdbState = {
    chatThreads: null,
    overlay: null,
    chatPutCount: 0,
    overlayPutCount: 0,
    failNextChatWrite: false,
    failNextOverlayWrite: false,
  };

  const g = globalThis as Record<string, unknown>;
  const prevWindow = g.window;
  const prevNavigator = g.navigator;

  const mockIndexedDB = {
    open: () => {
      const db = {
        objectStoreNames: {
          contains: (name: string) =>
            name === CHAT_THREADS_IDB_STORE || name === OVERLAY_IDB_STORE,
        },
        createObjectStore: () => undefined,
        transaction: (storeName: string, _mode: string) => {
          const tx: {
            error: { message: string } | null;
            oncomplete: (() => void) | null;
            onerror: (() => void) | null;
            onabort: (() => void) | null;
            objectStore: () => {
              get: () => {
                result: unknown;
                error: { message: string } | null;
                onsuccess: (() => void) | null;
                onerror: (() => void) | null;
              };
              put: (value: unknown) => void;
              delete: () => void;
            };
          } = {
            error: null,
            oncomplete: null,
            onerror: null,
            onabort: null,
            objectStore: () => ({
              get: () => {
                const req: {
                  result: unknown;
                  error: { message: string } | null;
                  onsuccess: (() => void) | null;
                  onerror: (() => void) | null;
                } = {
                  result: undefined,
                  error: null,
                  onsuccess: null,
                  onerror: null,
                };
                queueMicrotask(() => {
                  if (storeName === CHAT_THREADS_IDB_STORE) {
                    req.result = idb.chatThreads;
                  } else if (storeName === OVERLAY_IDB_STORE) {
                    req.result = idb.overlay;
                  }
                  req.onsuccess?.();
                });
                return req;
              },
              put: (value: unknown) => {
                queueMicrotask(() => {
                  if (storeName === CHAT_THREADS_IDB_STORE) {
                    if (idb.failNextChatWrite) {
                      idb.failNextChatWrite = false;
                      tx.error = { message: 'Simulated chat tx abort' };
                      tx.onabort?.();
                      return;
                    }
                    idb.chatThreads = structuredClone(value as ChatThread[]);
                    idb.chatPutCount += 1;
                  } else if (storeName === OVERLAY_IDB_STORE) {
                    if (idb.failNextOverlayWrite) {
                      idb.failNextOverlayWrite = false;
                      tx.error = { message: 'Simulated overlay tx abort' };
                      tx.onabort?.();
                      return;
                    }
                    idb.overlay = structuredClone(value as OverlayMap);
                    idb.overlayPutCount += 1;
                  }
                  tx.oncomplete?.();
                });
              },
              delete: () => {
                queueMicrotask(() => {
                  if (storeName === CHAT_THREADS_IDB_STORE) {
                    idb.chatThreads = null;
                  } else if (storeName === OVERLAY_IDB_STORE) {
                    idb.overlay = null;
                  }
                  tx.oncomplete?.();
                });
              },
            }),
          };
          return tx;
        },
      };
      const openReq: {
        result: typeof db;
        onupgradeneeded: (() => void) | null;
        onsuccess: (() => void) | null;
        onerror: (() => void) | null;
      } = {
        result: db,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      };
      queueMicrotask(() => {
        openReq.onupgradeneeded?.();
        openReq.onsuccess?.();
      });
      return openReq;
    },
  };

  const dispatch = (type: string, detail?: unknown) => {
    const ev = { type, detail };
    for (const cb of listeners.get(type) || []) {
      cb(ev);
    }
  };

  g.window = {
    indexedDB: mockIndexedDB,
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
    removeEventListener: (name: string, cb: (e: unknown) => void) => {
      const list = listeners.get(name) || [];
      listeners.set(
        name,
        list.filter((fn) => fn !== cb)
      );
    },
    dispatchEvent: (ev: { type?: string; detail?: unknown }) => {
      if (ev?.type) {
        dispatch(ev.type, ev.detail);
      }
      return true;
    },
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
      idb,
      setExclusiveLockHeld: (held: boolean) => {
        exclusiveLockHeld = held;
      },
      dispatch,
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

test('R16 P1-R15-01: Edit recorded BEFORE restore lease starts never wedges coordinator after rollback', async () => {
  await withR16BrowserEnv(async ({ store }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    store.set(LS_KEY, JSON.stringify(makeProfile('ORIGINAL')));

    const coordinator = new ProfileAutosaveCoordinator({ debounceMs: 25 });

    // Record JUST BEFORE while canPersist() is still true!
    assert.equal(canPersist(), true);
    coordinator.recordEdit(makeProfile('JUST BEFORE'));

    // Start restore lease + WAL BEFORE debounce timer fires (exact P1-R15-01 sequence)
    await sleep(5);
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

    // Wait for debounce timer to fire synchronously into !canPersist()
    await sleep(50);
    assert.equal(coordinator.getState().pendingRetry, true);
    assert.equal((JSON.parse(store.get(LS_KEY)!) as ScholarData).scratchpad, 'ORIGINAL');

    // Simulate Tab A abort & rollback to G1 (clears WAL & lease)
    await driver.delete('journal', PENDING_RESTORE_JOURNAL_KEY);
    store.delete(RESTORE_LEASE_LS_KEY);

    // Reconciling flush MUST recover and save JUST BEFORE (activeFlush must NOT be wedged!)
    await coordinator.flush({ reconcileFirst: true });
    assert.equal(coordinator.getState().pendingRetry, false);
    assert.equal(coordinator.getState().persistedEditRevision, 1);
    assert.equal((JSON.parse(store.get(LS_KEY)!) as ScholarData).scratchpad, 'JUST BEFORE');

    // Subsequent independent edit MUST also persist cleanly
    coordinator.recordEdit(makeProfile('LATER EDIT'));
    await sleep(60);
    assert.equal(coordinator.getState().persistedEditRevision, 2);
    assert.equal(coordinator.getState().pendingRetry, false);
    assert.equal((JSON.parse(store.get(LS_KEY)!) as ScholarData).scratchpad, 'LATER EDIT');

    coordinator.dispose();
  });
});

test('R16 P1-R15-01: Generation switch (G1 -> G2) after blocked debounce discards G1 edit and unblocks G2 autosave', async () => {
  await withR16BrowserEnv(async ({ store }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    store.set(LS_KEY, JSON.stringify(makeProfile('ORIGINAL')));
    const coordinator = new ProfileAutosaveCoordinator({ debounceMs: 25 });

    // Edit recorded while unlocked -> lease starts before debounce fires
    coordinator.recordEdit(makeProfile('STALE G1'));
    await sleep(5);
    store.set(
      RESTORE_LEASE_LS_KEY,
      JSON.stringify({
        ownerTabId: 'tab_a_restorer',
        updatedAt: Date.now(),
        expiresAt: Date.now() + 5000,
      })
    );
    setExternalRestoreActiveForTests(true);
    await sleep(50);
    assert.equal(coordinator.getState().pendingRetry, true);

    // Tab A commits G2 and Tab B switches generation to G2
    store.delete(RESTORE_LEASE_LS_KEY);
    setExternalRestoreActiveForTests(false);
    const nextMeta = await driver.switchGenerationAtomic({
      expectedActiveGeneration: 'G1',
      expectedRevision: 1,
      nextGeneration: 'G2',
      records: [],
    });
    syncGenerationState(nextMeta);
    markGenerationHydrated(nextMeta.activeGeneration, nextMeta.revision);
    store.set(LS_KEY, JSON.stringify(makeProfile('NEW G2')));
    coordinator.resetForGenerationChange(`${nextMeta.activeGeneration}:${nextMeta.revision}`);

    // Old G1 edit must NEVER overwrite NEW G2
    await coordinator.flush({ reconcileFirst: true });
    assert.equal((JSON.parse(store.get(LS_KEY)!) as ScholarData).scratchpad, 'NEW G2');

    // Subsequent edit in G2 MUST persist cleanly (no inherited wedged activeFlush)
    coordinator.recordEdit(makeProfile('LATER G2 EDIT'));
    await sleep(60);
    assert.equal((JSON.parse(store.get(LS_KEY)!) as ScholarData).scratchpad, 'LATER G2 EDIT');
    assert.equal(coordinator.getState().pendingRetry, false);

    coordinator.dispose();
  });
});

test('R16 P1-R15-02: Lock-denied chat & overlay full PNG writes retain snapshot and retry durably after lock release', async () => {
  await withR16BrowserEnv(async ({ idb, setExclusiveLockHeld, dispatch }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const fullPng = makeValidTestPngDataUrl(6000, 'r16-boot-lock');
    assert.ok(fullPng.length > 4096);
    const threadId = 'thr_r16_media';

    // Tab C holds exclusive boot recovery Web Lock
    setExclusiveLockHeld(true);

    saveChatThreads([
      {
        id: threadId,
        title: 'Ảnh R16',
        domain: 'it',
        createdAt: '2026-12-20T04:00:00.000Z',
        updatedAt: '2026-12-20T04:00:00.000Z',
        messages: [
          {
            id: 'msg_r16_1',
            role: 'user',
            content: 'Kiểm tra ảnh PNG khi lock',
            timestamp: '11:00',
            createdAt: '2026-12-20T04:00:00.000Z',
            attachmentPreviewUrl: fullPng,
            pastedImages: [fullPng],
          },
        ],
      },
    ]);

    updateTutorOverlayThread(threadId, () => [
      {
        id: 'msg_r16_1',
        role: 'user',
        content: 'Kiểm tra ảnh PNG khi lock',
        timestamp: '11:00',
        createdAt: '2026-12-20T04:00:00.000Z',
        attachmentPreviewUrl: fullPng,
        pastedImages: [fullPng],
      },
    ]);

    await sleep(30);
    assert.equal(idb.chatPutCount, 0);
    assert.equal(idb.overlayPutCount, 0);
    assert.equal(hasPendingChatThreadsPersist(), true);
    assert.equal(hasPendingTutorOverlayPersist(), true);

    // Release exclusive Web Lock -> automatic retry persists BOTH full PNG snapshots
    setExclusiveLockHeld(false);
    dispatch(EXTERNAL_RESTORE_STATE_EVENT, { active: false });
    await sleep(180);

    assert.equal(hasPendingChatThreadsPersist(), false);
    assert.equal(hasPendingTutorOverlayPersist(), false);
    assert.equal(idb.chatPutCount, 1);
    assert.equal(idb.overlayPutCount, 1);
    assert.equal(idb.chatThreads?.[0]?.messages?.[0]?.attachmentPreviewUrl, fullPng);
    assert.deepEqual(idb.chatThreads?.[0]?.messages?.[0]?.pastedImages, [fullPng]);
    assert.equal(idb.overlay?.[threadId]?.[0]?.attachmentPreviewUrl, fullPng);
    assert.deepEqual(idb.overlay?.[threadId]?.[0]?.pastedImages, [fullPng]);
  });
});

test('R16 P1-R15-02: Obsolete pending G1 media is discarded when G2 advances (with or without BroadcastChannel)', async () => {
  await withR16BrowserEnv(async ({ idb, setExclusiveLockHeld, dispatch }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const g1Png = makeValidTestPngDataUrl(6000, 'r16-g1-stale');
    const g2Png = makeValidTestPngDataUrl(6000, 'r16-g2-authoritative');
    const threadId = 'thr_gen_fence';

    // Hold lock while G1 attempts to persist media
    setExclusiveLockHeld(true);
    saveChatThreads([
      {
        id: threadId,
        title: 'G1 stale',
        domain: 'it',
        createdAt: '2026-12-20T04:00:00.000Z',
        updatedAt: '2026-12-20T04:00:00.000Z',
        messages: [
          {
            id: 'msg_g1',
            role: 'user',
            content: 'G1 msg',
            timestamp: '11:00',
            createdAt: '2026-12-20T04:00:00.000Z',
            attachmentPreviewUrl: g1Png,
          },
        ],
      },
    ]);
    updateTutorOverlayThread(threadId, () => [
      {
        id: 'msg_g1',
        role: 'user',
        content: 'G1 msg',
        timestamp: '11:00',
        createdAt: '2026-12-20T04:00:00.000Z',
        attachmentPreviewUrl: g1Png,
      },
    ]);
    await sleep(25);
    assert.equal(hasPendingChatThreadsPersist(), true);
    assert.equal(hasPendingTutorOverlayPersist(), true);

    // Case A: Simulate G2 commit WITHOUT BroadcastChannel (authoritative IDB meta advances)
    idb.chatThreads = [
      {
        id: threadId,
        title: 'G2 safe',
        domain: 'it',
        createdAt: '2026-12-20T04:01:00.000Z',
        updatedAt: '2026-12-20T04:01:00.000Z',
        messages: [
          {
            id: 'msg_g2',
            role: 'user',
            content: 'G2 msg',
            timestamp: '11:01',
            createdAt: '2026-12-20T04:01:00.000Z',
            attachmentPreviewUrl: g2Png,
          },
        ],
      },
    ];
    idb.overlay = {
      [threadId]: [
        {
          id: 'msg_g2',
          role: 'user',
          content: 'G2 msg',
          timestamp: '11:01',
          createdAt: '2026-12-20T04:01:00.000Z',
          attachmentPreviewUrl: g2Png,
        },
      ],
    };

    await driver.switchGenerationAtomic({
      expectedActiveGeneration: 'G1',
      expectedRevision: 1,
      nextGeneration: 'G2',
      records: [],
    });

    // Release lock -> authority check sees G2 meta, discards G1 pending media!
    setExclusiveLockHeld(false);
    await sleep(180);

    assert.equal(hasPendingChatThreadsPersist(), false);
    assert.equal(hasPendingTutorOverlayPersist(), false);
    assert.equal(idb.chatThreads?.[0]?.messages?.[0]?.attachmentPreviewUrl, g2Png);
    assert.equal(idb.overlay?.[threadId]?.[0]?.attachmentPreviewUrl, g2Png);

    // Case B: Also verify explicit generation-changed event discards pending writes immediately
    dispatch('scholaros:core-generation-changed', { activeGeneration: 'G2', revision: 2 });
    assert.equal(hasPendingChatThreadsPersist(), false);
    assert.equal(hasPendingTutorOverlayPersist(), false);
  });
});

test('R16 P1-R15-02: Transient IndexedDB tx abort retains pending full media until retry succeeds', async () => {
  await withR16BrowserEnv(async ({ idb }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const fullPng = makeValidTestPngDataUrl(6000, 'r16-tx-abort');
    const threadId = 'thr_tx_abort';
    idb.failNextChatWrite = true;
    idb.failNextOverlayWrite = true;

    saveChatThreads([
      {
        id: threadId,
        title: 'Retry after abort',
        domain: 'it',
        createdAt: '2026-12-20T04:00:00.000Z',
        updatedAt: '2026-12-20T04:00:00.000Z',
        messages: [
          {
            id: 'msg_abort_1',
            role: 'user',
            content: 'Abort then retry',
            timestamp: '11:00',
            createdAt: '2026-12-20T04:00:00.000Z',
            attachmentPreviewUrl: fullPng,
          },
        ],
      },
    ]);
    updateTutorOverlayThread(threadId, () => [
      {
        id: 'msg_abort_1',
        role: 'user',
        content: 'Abort then retry',
        timestamp: '11:00',
        createdAt: '2026-12-20T04:00:00.000Z',
        attachmentPreviewUrl: fullPng,
      },
    ]);

    await sleep(30);
    assert.equal(idb.chatPutCount, 0);
    assert.equal(idb.overlayPutCount, 0);
    assert.equal(hasPendingChatThreadsPersist(), true);
    assert.equal(hasPendingTutorOverlayPersist(), true);

    // Automatic timer retry succeeds on the second attempt
    await sleep(180);
    assert.equal(hasPendingChatThreadsPersist(), false);
    assert.equal(hasPendingTutorOverlayPersist(), false);
    assert.equal(idb.chatPutCount, 1);
    assert.equal(idb.overlayPutCount, 1);
    assert.equal(idb.chatThreads?.[0]?.messages?.[0]?.attachmentPreviewUrl, fullPng);
    assert.equal(idb.overlay?.[threadId]?.[0]?.attachmentPreviewUrl, fullPng);
  });
});
