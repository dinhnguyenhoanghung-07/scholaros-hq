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
  MEDIA_ACTIVE_WRITER_LOCK_NAME,
  MEDIA_SYNC_CHANNEL_NAME,
  MEDIA_SYNC_STATE_LS_KEY,
  announceSharedMediaPending,
  initMediaSyncCoordination,
} from '../storage/mediaSyncState';
import { RESTORE_RECOVERY_LOCK_NAME } from '../storage/restoreJournal';
import { buildFullScholarOSBackupPayloadAsync } from './backupStorage';
import { CHAT_THREADS_KEY, resetChatPersistStateForTests, saveChatThreads } from './chatStorage';
import { makeValidTestPngDataUrl } from './testPngFixture';
import {
  CHAT_THREADS_IDB_STORE,
  OVERLAY_IDB_STORE,
  TUTOR_OVERLAY_STORAGE_KEY,
  getTutorOverlaySnapshot,
  resetTutorOverlayCacheForTests,
  updateTutorOverlayThread,
  type OverlayMap,
} from './tutorOverlayStore';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withR19Env<T>(
  fn: (env: {
    store: Map<string, string>;
    idb: { chatThreads: ChatThread[] | null; overlay: OverlayMap | null };
    setQuotaExceeded: (enabled: boolean) => void;
    setCorruptReadBack: (enabled: boolean) => void;
    setLocksEnabled: (enabled: boolean) => void;
    setOtherLockHeld: (lockName: string, held: boolean) => void;
  }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const heldOtherLocks = new Set<string>();
  const idb: { chatThreads: ChatThread[] | null; overlay: OverlayMap | null } = {
    chatThreads: null,
    overlay: null,
  };
  let quotaExceeded = false;
  let corruptReadBack = false;
  let locksEnabled = true;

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
        transaction: (storeName: string) => {
          const tx = {
            error: null as { message: string } | null,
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
                    req.result = idb.overlay;
                  }
                  req.onsuccess?.();
                });
                return req;
              },
              put: (value: unknown) => {
                queueMicrotask(() => {
                  if (storeName === CHAT_THREADS_IDB_STORE) {
                    idb.chatThreads = value as ChatThread[];
                  } else if (storeName === OVERLAY_IDB_STORE) {
                    idb.overlay = value as OverlayMap;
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
        if (corruptReadBack && k === MEDIA_SYNC_STATE_LS_KEY) {
          store.set(k, '{"corrupted":true}');
          return;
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

  const applyNavigator = () => {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: locksEnabled
        ? {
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
          }
        : {},
    });
  };
  applyNavigator();

  try {
    return await fn({
      store,
      idb,
      setQuotaExceeded: (enabled) => {
        quotaExceeded = enabled;
      },
      setCorruptReadBack: (enabled) => {
        corruptReadBack = enabled;
      },
      setLocksEnabled: (enabled) => {
        locksEnabled = enabled;
        applyNavigator();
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

test('R19 P1-R18-01: announceSharedMediaPending verifies write read-back and reports QuotaExceededError', async () => {
  await withR19Env(async ({ setQuotaExceeded, setCorruptReadBack }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    // 1. Normal write succeeds with read-back match
    const okRes = announceSharedMediaPending({
      scope: 'chat',
      generationKey: 'G1:1',
      seq: 1,
      hasMedia: true,
    });
    assert.equal(okRes.lsPublished, true);
    assert.equal(okRes.coordinated, true);

    // 2. Read-back mismatch reports lsPublished: false
    setCorruptReadBack(true);
    const mismatchRes = announceSharedMediaPending({
      scope: 'overlay',
      generationKey: 'G1:1',
      seq: 1,
      hasMedia: true,
    });
    assert.equal(mismatchRes.lsPublished, false);
    assert.equal(mismatchRes.coordinated, true, 'Web Locks still provide cross-tab coordination');
    setCorruptReadBack(false);

    // 3. QuotaExceededError reports lsPublished: false
    setQuotaExceeded(true);
    const quotaRes = announceSharedMediaPending({
      scope: 'chat',
      generationKey: 'G1:1',
      seq: 2,
      hasMedia: true,
    });
    assert.equal(quotaRes.lsPublished, false);
    assert.equal(quotaRes.coordinated, true);
  });
});

test('R19 P1-R18-01: Under localStorage quota exhaustion, origin-wide Web Lock blocks cross-tab full export until released', async () => {
  await withR19Env(async ({ store, idb, setQuotaExceeded, setOtherLockHeld }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    // Seed empty pending list in localStorage, then exhaust quota
    store.set(
      MEDIA_SYNC_STATE_LS_KEY,
      JSON.stringify({ generationKey: 'G1:1', committedRevision: 1, pending: {} })
    );
    setQuotaExceeded(true);

    // Another tab holds the origin-wide shared active-writer lock despite LS showing pending: {}
    setOtherLockHeld(MEDIA_ACTIVE_WRITER_LOCK_NAME, true);

    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /chưa lưu hoàn tất/i
    );

    // Writer commits PNG to IDB and releases origin-wide lock
    const fullPng = makeValidTestPngDataUrl(6000, 'r19-quota-lock');
    idb.overlay = {
      thr_r19: [
        {
          id: 'msg_r19',
          role: 'user',
          content: 'Recovered under quota',
          timestamp: '12:00',
          createdAt: '2026-12-20T06:00:00.000Z',
          attachmentPreviewUrl: fullPng,
        },
      ],
    };
    setOtherLockHeld(MEDIA_ACTIVE_WRITER_LOCK_NAME, false);
    setQuotaExceeded(false);

    const payload = await buildFullScholarOSBackupPayloadAsync(createSeedData());
    assert.equal(payload.backupMode, 'full');
    assert.equal(payload.omittedMediaCount, 0);
    assert.ok(Object.values(payload.mediaPayloads || {}).some((e) => e.dataUrl === fullPng));
  });
});

test('R19 P1-R18-01: Full export fails closed when coordination is unavailable or marker JSON is corrupt', async () => {
  await withR19Env(async ({ store, setQuotaExceeded, setLocksEnabled }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    // Case A: Web Locks unavailable + localStorage quota full
    setLocksEnabled(false);
    setQuotaExceeded(true);
    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /Không thể xác minh trạng thái đồng bộ/i
    );

    // Case B: Corrupt JSON in scholaros_media_sync_state_v1 (even with Web Locks enabled)
    setQuotaExceeded(false);
    setLocksEnabled(true);
    store.set(MEDIA_SYNC_STATE_LS_KEY, '{invalid-json');
    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /Không thể xác minh trạng thái đồng bộ/i
    );
  });
});

test('R19 P1-R18-01: Under QuotaExceededError, compacted copies are NOT written to localStorage before IDB commit', async () => {
  await withR19Env(async ({ store, idb, setQuotaExceeded, setOtherLockHeld }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const fullPng = makeValidTestPngDataUrl(6000, 'r19-no-compact-ls');
    const threadId = 'thr_r19_compact';

    setOtherLockHeld(RESTORE_RECOVERY_LOCK_NAME, true);
    setQuotaExceeded(true);

    saveChatThreads([
      {
        id: threadId,
        title: 'Quota thread',
        domain: 'it',
        createdAt: '2026-12-20T06:00:00.000Z',
        updatedAt: '2026-12-20T06:00:00.000Z',
        messages: [
          {
            id: 'msg_q1',
            role: 'user',
            content: 'Full PNG under quota',
            timestamp: '12:00',
            createdAt: '2026-12-20T06:00:00.000Z',
            attachmentPreviewUrl: fullPng,
          },
        ],
      },
    ]);
    updateTutorOverlayThread(threadId, () => [
      {
        id: 'msg_q1',
        role: 'user',
        content: 'Full PNG under quota',
        timestamp: '12:00',
        createdAt: '2026-12-20T06:00:00.000Z',
        attachmentPreviewUrl: fullPng,
      },
    ]);

    assert.equal(store.has(CHAT_THREADS_KEY), false, 'Must not write compacted chatThreads while lsPublished is false');
    assert.equal(store.has(TUTOR_OVERLAY_STORAGE_KEY), false, 'Must not write compacted overlay while lsPublished is false');
    assert.equal(getTutorOverlaySnapshot()[threadId]?.[0]?.attachmentPreviewUrl, fullPng);

    // Release restore lock (quota still full) -> retry queue commits exact full PNG into IDB
    setOtherLockHeld(RESTORE_RECOVERY_LOCK_NAME, false);
    const deadline = Date.now() + 2000;
    while ((!idb.chatThreads || !idb.overlay) && Date.now() < deadline) {
      await sleep(40);
    }
    assert.equal(idb.chatThreads?.[0]?.messages?.[0]?.attachmentPreviewUrl, fullPng);
    assert.equal(idb.overlay?.[threadId]?.[0]?.attachmentPreviewUrl, fullPng);
  });
});

test('R19 P1-R18-01: BroadcastChannel mirror detects crashed remote media writer under quota while pruning dead non-media entries', async () => {
  await withR19Env(async ({ store, setQuotaExceeded }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();
    initMediaSyncCoordination();

    const remoteCh = new BroadcastChannel(MEDIA_SYNC_CHANNEL_NAME);
    if (typeof (remoteCh as unknown as { unref?: () => void }).unref === 'function') {
      (remoteCh as unknown as { unref: () => void }).unref();
    }
    try {
      // Simulate empty localStorage while quota is full
      store.set(
        MEDIA_SYNC_STATE_LS_KEY,
        JSON.stringify({ generationKey: 'G1:1', committedRevision: 1, pending: {} })
      );
      setQuotaExceeded(true);

      // 1. Dead remote non-media entry should be safely pruned -> export succeeds
      remoteCh.postMessage({
        type: 'media-pending',
        lsPublished: false,
        entry: {
          tabId: 'remote_dead_non_media',
          scope: 'chat',
          generationKey: 'G1:1',
          seq: 1,
          hasMedia: false,
          startedAt: Date.now() - 10_000,
          heartbeatAt: Date.now() - 10_000,
        },
      });
      await sleep(30);
      const nonMediaPayload = await buildFullScholarOSBackupPayloadAsync(createSeedData());
      assert.equal(nonMediaPayload.backupMode, 'full');

      // 2. Dead remote media entry (hasMedia: true) MUST fail closed as crashed_pending
      remoteCh.postMessage({
        type: 'media-pending',
        lsPublished: false,
        entry: {
          tabId: 'remote_crashed_media_tab',
          scope: 'chat',
          generationKey: 'G1:1',
          seq: 2,
          hasMedia: true,
          startedAt: Date.now() - 10_000,
          heartbeatAt: Date.now() - 10_000,
        },
      });
      await sleep(30);
      await assert.rejects(
        () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
        /đóng đột ngột|chưa kịp lưu hoàn tất/i
      );
    } finally {
      remoteCh.close();
    }
  });
});
