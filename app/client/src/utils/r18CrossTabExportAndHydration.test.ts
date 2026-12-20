import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import type { ChatThread } from '../types';
import {
  initializeStorageBoot,
  resetBootStateForTests,
  setActiveDriverForTests,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  MEDIA_SYNC_STATE_LS_KEY,
  resetSharedMediaSyncStateForGeneration,
  type SharedMediaSyncState,
} from '../storage/mediaSyncState';
import { buildFullScholarOSBackupPayloadAsync } from './backupStorage';
import { resetChatPersistStateForTests } from './chatStorage';
import { reconcilePreHydrationEdit } from './profileAutosaveCoordinator';
import { makeValidTestPngDataUrl } from './testPngFixture';
import {
  CHAT_THREADS_IDB_STORE,
  OVERLAY_IDB_STORE,
  resetTutorOverlayCacheForTests,
  type OverlayMap,
} from './tutorOverlayStore';

async function withR18Env<T>(
  fn: (env: {
    store: Map<string, string>;
    idb: { chatThreads: ChatThread[] | null; overlay: OverlayMap | null };
    setOtherLockHeld: (lockName: string, held: boolean) => void;
    setOnOverlayRead: (cb: (() => void) | undefined) => void;
  }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const heldOtherLocks = new Set<string>();
  const idb: { chatThreads: ChatThread[] | null; overlay: OverlayMap | null } = {
    chatThreads: null,
    overlay: null,
  };
  let onOverlayRead: (() => void) | undefined;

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
        transaction: (storeName: string) => ({
          error: null,
          oncomplete: null as (() => void) | null,
          onerror: null as (() => void) | null,
          onabort: null as (() => void) | null,
          objectStore: () => ({
            get: () => {
              const req = {
                result: undefined as unknown,
                error: null,
                onsuccess: null as (() => void) | null,
                onerror: null as (() => void) | null,
              };
              queueMicrotask(() => {
                if (storeName === CHAT_THREADS_IDB_STORE) {
                  req.result = idb.chatThreads;
                } else if (storeName === OVERLAY_IDB_STORE) {
                  if (onOverlayRead) {
                    const cb = onOverlayRead;
                    onOverlayRead = undefined;
                    cb();
                  }
                  req.result = idb.overlay;
                }
                req.onsuccess?.();
              });
              return req;
            },
            put: () => undefined,
            delete: () => undefined,
          }),
        }),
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
      idb,
      setOtherLockHeld: (lockName: string, held: boolean) => {
        if (held) heldOtherLocks.add(lockName);
        else heldOtherLocks.delete(lockName);
      },
      setOnOverlayRead: (cb) => {
        onOverlayRead = cb;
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

test('R18 P1-R17-01: Cross-tab live pending writer blocks full export in another open tab until committed', async () => {
  await withR18Env(async ({ store, idb, setOtherLockHeld }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const otherTabId = 'tab_other_live_writer';
    setOtherLockHeld(`scholaros_media_writer_alive_${otherTabId}`, true);

    const pendingState: SharedMediaSyncState = {
      generationKey: 'G1:1',
      committedRevision: 2,
      pending: {
        [`${otherTabId}:overlay`]: {
          tabId: otherTabId,
          scope: 'overlay',
          generationKey: 'G1:1',
          seq: 1,
          hasMedia: true,
          startedAt: Date.now(),
          heartbeatAt: Date.now(),
        },
      },
    };
    store.set(MEDIA_SYNC_STATE_LS_KEY, JSON.stringify(pendingState));

    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /chưa lưu hoàn tất/i
    );

    // Other tab commits durable PNG and releases liveness lock
    const fullPng = makeValidTestPngDataUrl(6000, 'r18-cross-tab');
    idb.overlay = {
      thr_cross: [
        {
          id: 'msg_c1',
          role: 'user',
          content: 'Cross tab PNG',
          timestamp: '12:00',
          createdAt: '2026-12-20T05:00:00.000Z',
          attachmentPreviewUrl: fullPng,
        },
      ],
    };
    setOtherLockHeld(`scholaros_media_writer_alive_${otherTabId}`, false);
    store.set(
      MEDIA_SYNC_STATE_LS_KEY,
      JSON.stringify({
        generationKey: 'G1:1',
        committedRevision: 3,
        pending: {},
      } satisfies SharedMediaSyncState)
    );

    const payload = await buildFullScholarOSBackupPayloadAsync(createSeedData());
    assert.equal(payload.backupMode, 'full');
    assert.equal(payload.omittedMediaCount, 0);
    assert.ok(Object.values(payload.mediaPayloads || {}).some((e) => e.dataUrl === fullPng));
  });
});

test('R18 P1-R17-01: Crashed writer with unresolved marker blocks full export immediately (fail-closed) until generation reset', async () => {
  await withR18Env(async ({ store }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const crashedTabId = 'tab_crashed_writer';
    const staleNow = Date.now() - 10_000;
    const crashedState: SharedMediaSyncState = {
      generationKey: 'G1:1',
      committedRevision: 4,
      pending: {
        [`${crashedTabId}:chat`]: {
          tabId: crashedTabId,
          scope: 'chat',
          generationKey: 'G1:1',
          seq: 2,
          hasMedia: true,
          startedAt: staleNow,
          heartbeatAt: staleNow,
        },
      },
    };
    store.set(MEDIA_SYNC_STATE_LS_KEY, JSON.stringify(crashedState));

    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /đóng đột ngột|chưa kịp lưu hoàn tất/i
    );

    // Authoritative restore advancing generation clears obsolete G1 crashed markers
    await driver.switchGenerationAtomic({
      expectedActiveGeneration: 'G1',
      expectedRevision: 1,
      nextGeneration: 'G2',
      records: [],
    });
    resetSharedMediaSyncStateForGeneration('G2:2');

    // Verify clean state once generation resets
    const parsed = JSON.parse(store.get(MEDIA_SYNC_STATE_LS_KEY)!) as SharedMediaSyncState;
    assert.equal(parsed.generationKey, 'G2:2');
    assert.deepEqual(parsed.pending, {});
  });
});

test('R18 P1-R17-01: Cross-tab committedRevision bump mid-snapshot read triggers consistency rejection when continuously mutating', async () => {
  await withR18Env(async ({ store, setOnOverlayRead }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    let rev = 1;
    const bumpRevision = () => {
      rev += 1;
      store.set(
        MEDIA_SYNC_STATE_LS_KEY,
        JSON.stringify({
          generationKey: 'G1:1',
          committedRevision: rev,
          pending: {},
        } satisfies SharedMediaSyncState)
      );
      setOnOverlayRead(bumpRevision);
    };

    store.set(
      MEDIA_SYNC_STATE_LS_KEY,
      JSON.stringify({
        generationKey: 'G1:1',
        committedRevision: rev,
        pending: {},
      } satisfies SharedMediaSyncState)
    );
    setOnOverlayRead(bumpRevision);

    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /đang thay đổi|chưa lưu hoàn tất/i
    );
  });
});

test('R18 P1-R17-02: reconcilePreHydrationEdit preserves early edit over older and strictly newer IDB snapshots', () => {
  const bootBase = createSeedData();
  bootBase.scratchpad = 'ORIGINAL';
  bootBase.updatedAt = '2026-12-20T04:00:00.000Z';

  const preEdit = { ...bootBase, scratchpad: 'EARLY EDIT' };

  // Case 1: IDB same or older timestamp -> preEdit wins cleanly
  const olderIdb = { ...bootBase, scratchpad: 'OLD IDB', updatedAt: '2026-12-20T03:59:00.000Z' };
  const res1 = reconcilePreHydrationEdit(bootBase, preEdit, olderIdb);
  assert.equal(res1.scratchpad, 'EARLY EDIT');

  // Case 2: IDB strictly newer timestamp -> keeps newer IDB non-edited fields AND preserves user's EARLY EDIT
  const newerIdb = {
    ...bootBase,
    scratchpad: 'NEWER IDB SCRATCHPAD',
    updatedAt: '2026-12-20T04:05:00.000Z',
    settings: { ...bootBase.settings, userName: 'Newer Name From IDB' },
  };
  const res2 = reconcilePreHydrationEdit(bootBase, preEdit, newerIdb);
  assert.equal(res2.scratchpad, 'EARLY EDIT');
  assert.equal(res2.settings.userName, 'Newer Name From IDB');
  assert.equal(res2.updatedAt, '2026-12-20T04:05:00.000Z');
});
