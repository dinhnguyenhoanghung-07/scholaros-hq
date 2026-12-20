import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import { createSeedData } from '../data/seedData';
import {
  initializeStorageBoot,
  resetBootStateForTests,
  setActiveDriverForTests,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  MEDIA_SYNC_CACHE_NAME,
  MEDIA_SYNC_COMPLETED_IDB_STORE,
  MEDIA_SYNC_IDB_NAME,
  MEDIA_SYNC_IDB_STORE,
  MEDIA_SYNC_STATE_LS_KEY,
} from '../storage/mediaSyncState';
import type { ChatThread } from '../types';
import { buildFullScholarOSBackupPayloadAsync } from './backupStorage';
import {
  reconcileHydratedChatThreads,
  resetChatPersistStateForTests,
  serializeChatThreadsCanonical,
} from './chatStorage';
import {
  CHAT_THREADS_IDB_STORE,
  OVERLAY_IDB_STORE,
  resetTutorOverlayCacheForTests,
} from './tutorOverlayStore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SW_PATH = path.resolve(__dirname, '../../public/sw.js');

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

test('R22 P1-R21-01: shipped public/sw.js preserves media-sync WAL & unrelated caches and skips WAL fetches', async () => {
  const swSource = fs.readFileSync(SW_PATH, 'utf8');
  const cacheNames = new Set<string>([
    'scholaros-shell-v0',
    'scholaros-shell-v1',
    MEDIA_SYNC_CACHE_NAME,
    'unrelated-cache-v1',
  ]);
  const deletedCaches: string[] = [];
  const listeners = new Map<string, (ev: Record<string, unknown>) => void>();

  const mockCaches = {
    keys: async () => Array.from(cacheNames),
    delete: async (key: string) => {
      deletedCaches.push(key);
      return cacheNames.delete(key);
    },
    open: async (name: string) => {
      cacheNames.add(name);
      return {
        addAll: async () => undefined,
        put: async () => undefined,
        match: async () => undefined,
      };
    },
    match: async () => {
      throw new Error('Global caches.match must not be called for offline shell fallback');
    },
  };

  const sandbox = {
    URL,
    Set,
    Promise,
    caches: mockCaches,
    fetch: async () => {
      throw new Error('offline');
    },
    self: {
      location: { origin: 'http://127.0.0.1' },
      skipWaiting: () => undefined,
      clients: { claim: async () => undefined },
      addEventListener: (type: string, handler: (ev: Record<string, unknown>) => void) => {
        listeners.set(type, handler);
      },
    },
  };

  vm.runInNewContext(swSource, sandbox, { filename: 'sw.js' });

  const activateHandler = listeners.get('activate');
  assert.ok(activateHandler, 'sw.js must register an activate listener');

  let waitPromise: Promise<unknown> = Promise.resolve();
  activateHandler({
    waitUntil: (p: Promise<unknown>) => {
      waitPromise = p;
    },
  });
  await waitPromise;

  assert.deepEqual(deletedCaches, ['scholaros-shell-v0']);
  assert.equal(cacheNames.has('scholaros-shell-v0'), false);
  assert.equal(cacheNames.has('scholaros-shell-v1'), true);
  assert.equal(cacheNames.has(MEDIA_SYNC_CACHE_NAME), true);
  assert.equal(cacheNames.has('unrelated-cache-v1'), true);

  const fetchHandler = listeners.get('fetch');
  assert.ok(fetchHandler, 'sw.js must register a fetch listener');

  let walIntercepted = false;
  fetchHandler({
    request: {
      method: 'GET',
      url: 'http://127.0.0.1/__scholaros_media_sync__/pending/tab1:chat',
    },
    respondWith: () => {
      walIntercepted = true;
    },
  });
  assert.equal(walIntercepted, false, 'sw.js must never intercept internal WAL requests');

  let offlinePromise: Promise<unknown> | null = null;
  fetchHandler({
    request: {
      method: 'GET',
      url: 'http://127.0.0.1/index.html',
    },
    respondWith: (p: Promise<unknown>) => {
      offlinePromise = p;
    },
  });
  assert.ok(offlinePromise, 'sw.js should handle offline app requests via CACHE_NAME');
  await offlinePromise;
});

test('R22 P1-R21-02: reconcileHydratedChatThreads skips redundant save for identical/compacted snapshots and persists real merges', () => {
  const pngUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  const idbThread: ChatThread = {
    id: 'thr-1',
    title: 'Ảnh học tập',
    domain: 'it',
    createdAt: '2026-12-20T01:00:00.000Z',
    updatedAt: '2026-12-20T01:05:00.000Z',
    messages: [
      {
        id: 'm1',
        role: 'user',
        content: 'Xem giúp anh ảnh này',
        timestamp: '08:01',
        createdAt: '2026-12-20T01:01:00.000Z',
        attachmentPreviewUrl: pngUrl,
      },
    ],
  };

  // Simulate compacted localStorage thread (missing attachmentPreviewUrl + different key order + explicit undefined)
  const compactedLsThread: ChatThread = {
    updatedAt: '2026-12-20T01:05:00.000Z',
    id: 'thr-1',
    messages: [
      {
        createdAt: '2026-12-20T01:01:00.000Z',
        timestamp: '08:01',
        content: 'Xem giúp anh ảnh này',
        role: 'user',
        id: 'm1',
        attachmentPreviewUrl: undefined,
      },
    ],
    domain: 'it',
    title: 'Ảnh học tập',
    createdAt: '2026-12-20T01:00:00.000Z',
  };

  const emptyStarter: ChatThread = {
    id: 'thr-starter',
    title: 'Cuộc trò chuyện mới ✨',
    domain: 'general',
    createdAt: '2026-12-20T02:00:00.000Z',
    updatedAt: '2026-12-20T02:00:00.000Z',
    messages: [],
  };

  // 1. Compacted LS + IDB match canonically -> needsPersist MUST be false and media preserved
  const reconciledMatch = reconcileHydratedChatThreads(
    [compactedLsThread, emptyStarter],
    [idbThread],
    {}
  );
  assert.equal(reconciledMatch.needsPersist, false);
  assert.equal(reconciledMatch.threads.length, 1);
  assert.equal(reconciledMatch.threads[0].messages[0].attachmentPreviewUrl, pngUrl);
  assert.equal(
    reconciledMatch.canonical,
    serializeChatThreadsCanonical([idbThread])
  );

  // 2. Untouched fresh starter thread with no IDB history -> needsPersist MUST be false
  const reconciledEmpty = reconcileHydratedChatThreads([emptyStarter], null, {});
  assert.equal(reconciledEmpty.needsPersist, false);

  // 3. Richer overlay message missing from IDB -> needsPersist MUST be true
  const reconciledMerge = reconcileHydratedChatThreads(
    [compactedLsThread],
    [idbThread],
    {
      'thr-1': [
        {
          id: 'm2',
          role: 'assistant',
          content: 'Câu trả lời mới từ overlay',
          timestamp: '08:06',
          createdAt: '2026-12-20T01:06:00.000Z',
        },
      ],
    }
  );
  assert.equal(reconciledMerge.needsPersist, true);
  assert.equal(reconciledMerge.threads[0].messages.length, 2);
  assert.equal(reconciledMerge.threads[0].messages[1].id, 'm2');
});

test('R22 P2-R21-02: blocked v1->v2 media_sync_db upgrade returns actionable error quickly, attaches onversionchange, and recovers', async () => {
  const store = new Map<string, string>();
  const pendingMarkers = new Map<string, unknown>();
  const completedMarkers = new Map<string, unknown>();
  let simulateBlocked = true;
  let versionChangeClosed = false;
  const holder: { lastMediaSyncDb: { onversionchange: (() => void) | null } | null } = {
    lastMediaSyncDb: null,
  };

  const g = globalThis as Record<string, unknown>;
  const prevWindow = g.window;
  const prevNavigator = g.navigator;

  const mockIndexedDB = {
    open: (dbName: string) => {
      const isMediaSyncDb = dbName === MEDIA_SYNC_IDB_NAME;
      const req: {
        result: unknown;
        onblocked: (() => void) | null;
        onupgradeneeded: (() => void) | null;
        onsuccess: (() => void) | null;
        onerror: (() => void) | null;
      } = {
        result: null,
        onblocked: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      };

      queueMicrotask(() => {
        if (isMediaSyncDb && simulateBlocked) {
          req.onblocked?.();
          return;
        }
        const db = {
          onversionchange: null as (() => void) | null,
          objectStoreNames: {
            contains: (name: string) =>
              isMediaSyncDb
                ? name === MEDIA_SYNC_IDB_STORE || name === MEDIA_SYNC_COMPLETED_IDB_STORE
                : name === CHAT_THREADS_IDB_STORE || name === OVERLAY_IDB_STORE,
          },
          createObjectStore: () => undefined,
          close: () => {
            if (isMediaSyncDb) versionChangeClosed = true;
          },
          transaction: (storeNames: string | string[]) => {
            const names = Array.isArray(storeNames) ? storeNames : [storeNames];
            let pendingOps = 0;
            let completed = false;
            const tx: {
              oncomplete: (() => void) | null;
              onerror: (() => void) | null;
              onabort: (() => void) | null;
              error: Error | null;
              objectStore: (name: string) => unknown;
            } = {
              oncomplete: null,
              onerror: null,
              onabort: null,
              error: null,
              objectStore: (name: string) => {
                const map =
                  name === MEDIA_SYNC_IDB_STORE
                    ? pendingMarkers
                    : name === MEDIA_SYNC_COMPLETED_IDB_STORE
                      ? completedMarkers
                      : null;
                const finishOp = () => {
                  pendingOps -= 1;
                  if (pendingOps === 0 && !completed) {
                    completed = true;
                    queueMicrotask(() => tx.oncomplete?.());
                  }
                };
                const makeReq = (result: unknown) => {
                  const r: { result: unknown; onsuccess: (() => void) | null; onerror: (() => void) | null } = {
                    result,
                    onsuccess: null,
                    onerror: null,
                  };
                  pendingOps += 1;
                  queueMicrotask(() => {
                    r.onsuccess?.();
                    finishOp();
                  });
                  return r;
                };
                return {
                  getAll: () => makeReq(map ? Array.from(map.values()) : []),
                  get: (key: string) => makeReq(map ? map.get(key) : undefined),
                  put: (val: unknown, key: string) => {
                    if (map) map.set(key, val);
                    return makeReq(key);
                  },
                  delete: (key: string) => {
                    if (map) map.delete(key);
                    return makeReq(undefined);
                  },
                  clear: () => {
                    if (map) map.clear();
                    return makeReq(undefined);
                  },
                };
              },
            };
            void names;
            return tx;
          },
        };
        if (isMediaSyncDb) holder.lastMediaSyncDb = db;
        req.result = db;
        req.onupgradeneeded?.();
        req.onsuccess?.();
      });

      return req;
    },
  };

  const mockWindow = {
    indexedDB: mockIndexedDB,
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      get length() {
        return store.size;
      },
    },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => true,
  };

  g.window = mockWindow;
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      locks: {
        request: async (
          _name: string,
          _opts: unknown,
          cb: (lock: object | null) => Promise<unknown>
        ) => cb({ name: _name }),
      },
    },
  });

  try {
    resetChatPersistStateForTests();
    resetTutorOverlayCacheForTests();
    resetBootStateForTests();

    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    store.set(
      MEDIA_SYNC_STATE_LS_KEY,
      JSON.stringify({ generationKey: 'G1:1', committedRevision: 1, pending: {} })
    );

    const startMs = Date.now();
    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /phiên bản cũ|nâng cấp cơ sở dữ liệu|đóng hoặc tải lại/i
    );
    const elapsedMs = Date.now() - startMs;
    assert.ok(elapsedMs < 1500, `Blocked upgrade must fail fast, took ${elapsedMs}ms`);

    // Simulate legacy v1 tab closing -> next export retries open and upgrades cleanly
    simulateBlocked = false;
    await sleep(20);
    const payload = await buildFullScholarOSBackupPayloadAsync(createSeedData());
    assert.equal(payload.backupMode, 'full');

    assert.ok(holder.lastMediaSyncDb && typeof holder.lastMediaSyncDb.onversionchange === 'function');
    holder.lastMediaSyncDb.onversionchange();
    assert.equal(versionChangeClosed, true, 'onversionchange must close active v2 DB handle');
  } finally {
    resetChatPersistStateForTests();
    resetTutorOverlayCacheForTests();
    resetBootStateForTests();
    if (prevWindow === undefined) {
      delete g.window;
    } else {
      g.window = prevWindow;
    }
    if (prevNavigator === undefined) {
      delete (g as { navigator?: unknown }).navigator;
    } else {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: prevNavigator,
      });
    }
  }
});
