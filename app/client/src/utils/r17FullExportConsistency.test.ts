import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import type { ChatThread } from '../types';
import {
  initializeStorageBoot,
  resetBootStateForTests,
  setActiveDriverForTests,
  syncGenerationState,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import { RESTORE_RECOVERY_LOCK_NAME } from '../storage/restoreJournal';
import { buildFullScholarOSBackupPayloadAsync } from './backupStorage';
import {
  hasPendingChatThreadsPersist,
  resetChatPersistStateForTests,
  saveChatThreads,
} from './chatStorage';
import { makeValidTestPngDataUrl } from './testPngFixture';
import {
  CHAT_THREADS_IDB_STORE,
  OVERLAY_IDB_STORE,
  hasPendingTutorOverlayPersist,
  resetTutorOverlayCacheForTests,
  updateTutorOverlayThread,
  type OverlayMap,
} from './tutorOverlayStore';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function pngBytesFromDataUrl(dataUrl: string): Buffer {
  const commaIdx = dataUrl.indexOf(',');
  return Buffer.from(dataUrl.slice(commaIdx + 1), 'base64');
}

interface MockIdbEnv {
  chatThreads: ChatThread[] | null;
  overlay: OverlayMap | null;
  abortChatWrites: boolean;
  abortOverlayWrites: boolean;
  onNextOverlayRead?: () => void;
}

async function withR17Env<T>(
  fn: (env: {
    store: Map<string, string>;
    idb: MockIdbEnv;
    setExclusiveLockHeld: (held: boolean) => void;
  }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  let exclusiveLockHeld = false;
  const idb: MockIdbEnv = {
    chatThreads: null,
    overlay: null,
    abortChatWrites: false,
    abortOverlayWrites: false,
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
        transaction: (storeName: string) => {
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
                    if (idb.onNextOverlayRead) {
                      const hook = idb.onNextOverlayRead;
                      idb.onNextOverlayRead = undefined;
                      hook();
                    }
                    req.result = idb.overlay;
                  }
                  req.onsuccess?.();
                });
                return req;
              },
              put: (value: unknown) => {
                queueMicrotask(() => {
                  if (storeName === CHAT_THREADS_IDB_STORE) {
                    if (idb.abortChatWrites) {
                      tx.error = { message: 'Injected chat abort' };
                      tx.onabort?.();
                      return;
                    }
                    idb.chatThreads = structuredClone(value as ChatThread[]);
                  } else if (storeName === OVERLAY_IDB_STORE) {
                    if (idb.abortOverlayWrites) {
                      tx.error = { message: 'Injected overlay abort' };
                      tx.onabort?.();
                      return;
                    }
                    idb.overlay = structuredClone(value as OverlayMap);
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

test('R17 P1-R16-01: Full export rejects while exclusive Web Lock keeps media pending, then succeeds byte-for-byte after release', async () => {
  await withR17Env(async ({ setExclusiveLockHeld }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const pngUrl = makeValidTestPngDataUrl(6000, 'r17-lock-export');
    const expectedBytes = pngBytesFromDataUrl(pngUrl);
    const threadId = 'thr_r17_lock';

    setExclusiveLockHeld(true);
    saveChatThreads([
      {
        id: threadId,
        title: 'Lock pending PNG',
        domain: 'it',
        createdAt: '2026-12-20T05:00:00.000Z',
        updatedAt: '2026-12-20T05:00:00.000Z',
        messages: [
          {
            id: 'msg_1',
            role: 'user',
            content: 'PNG while locked',
            timestamp: '12:00',
            createdAt: '2026-12-20T05:00:00.000Z',
            attachmentPreviewUrl: pngUrl,
          },
        ],
      },
    ]);
    updateTutorOverlayThread(threadId, () => [
      {
        id: 'msg_1',
        role: 'user',
        content: 'PNG while locked',
        timestamp: '12:00',
        createdAt: '2026-12-20T05:00:00.000Z',
        attachmentPreviewUrl: pngUrl,
      },
    ]);
    await sleep(20);
    assert.equal(hasPendingChatThreadsPersist(), true);
    assert.equal(hasPendingTutorOverlayPersist(), true);

    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /chưa lưu hoàn tất/i
    );

    // Release lock -> full export flushes & embeds exact PNG bytes with 0 omissions
    setExclusiveLockHeld(false);
    const payload = await buildFullScholarOSBackupPayloadAsync(createSeedData());
    assert.equal(payload.backupMode, 'full');
    assert.equal(payload.omittedMediaCount, 0);
    const entries = Object.values(payload.mediaPayloads || {});
    assert.ok(entries.length >= 2);
    assert.ok(entries.every((e) => Buffer.compare(pngBytesFromDataUrl(e.dataUrl), expectedBytes) === 0));
  });
});

test('R17 P1-R16-01: Full export rejects while transient IDB tx aborts keep media pending, then succeeds after recovery', async () => {
  await withR17Env(async ({ idb }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const pngUrl = makeValidTestPngDataUrl(6000, 'r17-abort-export');
    const expectedBytes = pngBytesFromDataUrl(pngUrl);
    const threadId = 'thr_r17_abort';

    idb.abortChatWrites = true;
    idb.abortOverlayWrites = true;

    saveChatThreads([
      {
        id: threadId,
        title: 'Abort pending PNG',
        domain: 'it',
        createdAt: '2026-12-20T05:00:00.000Z',
        updatedAt: '2026-12-20T05:00:00.000Z',
        messages: [
          {
            id: 'msg_abort',
            role: 'user',
            content: 'PNG abort',
            timestamp: '12:00',
            createdAt: '2026-12-20T05:00:00.000Z',
            attachmentPreviewUrl: pngUrl,
          },
        ],
      },
    ]);
    updateTutorOverlayThread(threadId, () => [
      {
        id: 'msg_abort',
        role: 'user',
        content: 'PNG abort',
        timestamp: '12:00',
        createdAt: '2026-12-20T05:00:00.000Z',
        attachmentPreviewUrl: pngUrl,
      },
    ]);

    await sleep(20);
    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /chưa lưu hoàn tất/i
    );

    idb.abortChatWrites = false;
    idb.abortOverlayWrites = false;

    const payload = await buildFullScholarOSBackupPayloadAsync(createSeedData());
    assert.equal(payload.backupMode, 'full');
    assert.equal(payload.omittedMediaCount, 0);
    const entries = Object.values(payload.mediaPayloads || {});
    assert.ok(entries.length >= 2);
    assert.ok(entries.every((e) => Buffer.compare(pngBytesFromDataUrl(e.dataUrl), expectedBytes) === 0));
  });
});

test('R17 P1-R16-01: Full export rejects if new pending media mutates while IDB snapshot read is in flight', async () => {
  await withR17Env(async ({ idb, setExclusiveLockHeld }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const newPngUrl = makeValidTestPngDataUrl(6000, 'r17-mid-read');
    const threadId = 'thr_r17_mid';

    idb.onNextOverlayRead = () => {
      // Simulate user sending a brand-new PNG right during snapshot read while lock blocks flush
      setExclusiveLockHeld(true);
      updateTutorOverlayThread(threadId, () => [
        {
          id: 'msg_mid',
          role: 'user',
          content: 'Mid-read PNG',
          timestamp: '12:01',
          createdAt: '2026-12-20T05:01:00.000Z',
          attachmentPreviewUrl: newPngUrl,
        },
      ]);
    };

    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /chưa lưu hoàn tất/i
    );
  });
});

test('R17 P1-R16-01: Full export fails closed when current tab is stale-generation fenced', async () => {
  await withR17Env(async () => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    syncGenerationState({
      id: 'generations',
      schemaVersion: 1,
      activeGeneration: 'G2',
      revision: 2,
      updatedAt: new Date().toISOString(),
    });

    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /thế hệ dữ liệu mới nhất/i
    );
  });
});
