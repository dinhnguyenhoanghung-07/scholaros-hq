import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import {
  initializeStorageBoot,
  resetBootStateForTests,
  setActiveDriverForTests,
  syncGenerationState,
} from '../storage/bootstrap';
import { STORAGE_SCHEMA_VERSION } from '../storage/contracts';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  MEDIA_SYNC_COMPLETED_IDB_STORE,
  MEDIA_SYNC_IDB_NAME,
  MEDIA_SYNC_IDB_STORE,
  MEDIA_SYNC_STATE_LS_KEY,
} from '../storage/mediaSyncState';
import type { ChatThread } from '../types';
import {
  CHAT_THREADS_KEY,
  flushPendingChatThreadsPersist,
  markChatThreadDeleted,
  mergeChatThreadsWithDurable,
  resetChatPersistStateForTests,
  saveChatThreads,
} from './chatStorage';
import {
  readChatTombstonesSync,
  resetInMemoryChatTombstonesForGeneration,
} from './chatTombstones';
import {
  LS_KEY,
  loadFromIndexedDBStrict,
  pickFresherDurableProfile,
  readDurableProfileWriteRevision,
  saveLocalDataWithStatus,
} from './storage';
import {
  CHAT_THREADS_IDB_STORE,
  OVERLAY_IDB_STORE,
  deleteTutorOverlayThread,
  flushPendingTutorOverlayPersist,
  mergeOverlayMapsWithDurable,
  resetTutorOverlayCacheForTests,
  updateTutorOverlayThread,
  type OverlayMap,
} from './tutorOverlayStore';

async function withR24Env<T>(
  fn: (env: {
    store: Map<string, string>;
    chatIdb: { threads: ChatThread[] | null; overlay: OverlayMap | null };
    profileIdb: { primary: unknown };
    setAbortNextProfileIdbPut: (abort: boolean) => void;
    driver: MemoryStorageDriver;
  }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const chatIdb = { threads: null as ChatThread[] | null, overlay: null as OverlayMap | null };
  const profileIdb = { primary: null as unknown };
  const pendingMarkers = new Map<string, unknown>();
  const completedMarkers = new Map<string, unknown>();
  let abortNextProfileIdbPut = false;

  const g = globalThis as Record<string, unknown>;
  const prevWindow = g.window;
  const prevNavigator = g.navigator;

  const mockIndexedDB = {
    open: (dbName: string) => {
      const isMediaSyncDb = dbName === MEDIA_SYNC_IDB_NAME;
      const isProfileDb = dbName === 'ScholarOSDB';
      const req: {
        result: unknown;
        onblocked: (() => void) | null;
        onupgradeneeded: (() => void) | null;
        onsuccess: (() => void) | null;
        onerror: (() => void) | null;
      } = { result: null, onblocked: null, onupgradeneeded: null, onsuccess: null, onerror: null };

      queueMicrotask(() => {
        const db = {
          onversionchange: null as (() => void) | null,
          objectStoreNames: {
            contains: (name: string) => {
              if (isMediaSyncDb) {
                return name === MEDIA_SYNC_IDB_STORE || name === MEDIA_SYNC_COMPLETED_IDB_STORE;
              }
              if (isProfileDb) return name === 'snapshots';
              return name === CHAT_THREADS_IDB_STORE || name === OVERLAY_IDB_STORE;
            },
          },
          createObjectStore: () => undefined,
          close: () => undefined,
          transaction: () => {
            let pendingOps = 0;
            let completed = false;
            let aborted = false;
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
                const finishOp = () => {
                  pendingOps -= 1;
                  if (pendingOps === 0 && !completed && !aborted) {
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
                    if (aborted) return;
                    r.onsuccess?.();
                    finishOp();
                  });
                  return r;
                };
                const markerMap =
                  name === MEDIA_SYNC_IDB_STORE
                    ? pendingMarkers
                    : name === MEDIA_SYNC_COMPLETED_IDB_STORE
                      ? completedMarkers
                      : null;

                return {
                  getAll: () => makeReq(markerMap ? Array.from(markerMap.values()) : []),
                  get: () => {
                    if (isMediaSyncDb) return makeReq(undefined);
                    if (isProfileDb) return makeReq(structuredClone(profileIdb.primary));
                    if (name === CHAT_THREADS_IDB_STORE) return makeReq(structuredClone(chatIdb.threads));
                    if (name === OVERLAY_IDB_STORE) return makeReq(structuredClone(chatIdb.overlay));
                    return makeReq(undefined);
                  },
                  put: (val: unknown, key?: string) => {
                    if (isProfileDb && abortNextProfileIdbPut) {
                      abortNextProfileIdbPut = false;
                      aborted = true;
                      tx.error = new Error('Simulated ScholarOSDB tx abort');
                      queueMicrotask(() => tx.onabort?.());
                      return { result: undefined, onsuccess: null, onerror: null };
                    }
                    if (isMediaSyncDb && markerMap && key !== undefined) {
                      markerMap.set(key, structuredClone(val));
                    } else if (isProfileDb) {
                      profileIdb.primary = structuredClone(val);
                    } else if (name === CHAT_THREADS_IDB_STORE) {
                      chatIdb.threads = structuredClone(val as ChatThread[]);
                    } else if (name === OVERLAY_IDB_STORE) {
                      chatIdb.overlay = structuredClone(val as OverlayMap);
                    }
                    return makeReq(key);
                  },
                  delete: (key?: string) => {
                    if (isMediaSyncDb && markerMap && key !== undefined) markerMap.delete(key);
                    else if (isProfileDb) profileIdb.primary = null;
                    else if (name === CHAT_THREADS_IDB_STORE) chatIdb.threads = null;
                    else if (name === OVERLAY_IDB_STORE) chatIdb.overlay = null;
                    return makeReq(undefined);
                  },
                  clear: () => {
                    if (markerMap) markerMap.clear();
                    return makeReq(undefined);
                  },
                };
              },
            };
            return tx;
          },
        };
        req.result = db;
        req.onupgradeneeded?.();
        req.onsuccess?.();
      });
      return req;
    },
  };

  g.window = {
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
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      locks: {
        request: async (
          name: string,
          opts: { mode?: string; ifAvailable?: boolean },
          cb: (lock: object | null) => Promise<unknown>
        ) => cb({ name, mode: opts?.mode || 'exclusive' }),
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
    return await fn({
      store,
      chatIdb,
      profileIdb,
      setAbortNextProfileIdbPut: (a) => {
        abortNextProfileIdbPut = a;
      },
      driver,
    });
  } finally {
    resetChatPersistStateForTests();
    resetTutorOverlayCacheForTests();
    resetBootStateForTests();
    if (prevWindow === undefined) delete g.window;
    else g.window = prevWindow;
    if (prevNavigator === undefined) delete (g as { navigator?: unknown }).navigator;
    else Object.defineProperty(globalThis, 'navigator', { configurable: true, value: prevNavigator });
  }
}

test('R24 P0-R23-01: G1 delete tombstone is ignored after G2 restore so restored PNG survives new chat in stale tab', async () => {
  const png =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  await withR24Env(async ({ chatIdb, driver }) => {
    const restoredThread: ChatThread = {
      id: 'thr_restored',
      title: 'Restored PNG chat',
      domain: 'it',
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-20T10:01:00.000Z',
      messages: [
        {
          id: 'm_png',
          role: 'user',
          content: 'Original PNG',
          timestamp: '10:01',
          createdAt: '2026-12-20T10:01:00.000Z',
          attachmentPreviewUrl: png,
        },
      ],
    };

    // Tab A deletes thr_restored in G1:1 (leaving an in-memory G1 tombstone)
    markChatThreadDeleted('thr_restored');
    deleteTutorOverlayThread('thr_restored');
    assert.ok(readChatTombstonesSync().deletedThreads.thr_restored > 0);

    // Tab B restores backup into G2:2 containing thr_restored + PNG
    await driver.put('meta', 'generations', {
      id: 'generations',
      activeGeneration: 'G2',
      revision: 2,
      updatedAt: new Date().toISOString(),
      schemaVersion: STORAGE_SCHEMA_VERSION,
    });
    syncGenerationState({
      id: 'generations',
      activeGeneration: 'G2',
      revision: 2,
      updatedAt: new Date().toISOString(),
      schemaVersion: STORAGE_SCHEMA_VERSION,
    });
    chatIdb.threads = [structuredClone(restoredThread)];
    chatIdb.overlay = { thr_restored: structuredClone(restoredThread.messages) };

    // Even WITHOUT calling resetInMemoryChatTombstonesForGeneration first, generation-scoped tombstones MUST ignore G1 deletion!
    const newThread: ChatThread = {
      id: 'thr_new_g2',
      title: 'New chat from A',
      domain: 'it',
      createdAt: '2026-12-20T10:05:00.000Z',
      updatedAt: '2026-12-20T10:05:00.000Z',
      messages: [
        {
          id: 'm_new',
          role: 'user',
          content: 'Hello G2',
          timestamp: '10:05',
          createdAt: '2026-12-20T10:05:00.000Z',
        },
      ],
    };
    saveChatThreads([newThread]);
    updateTutorOverlayThread('thr_new_g2', () => newThread.messages);
    await flushPendingChatThreadsPersist();
    await flushPendingTutorOverlayPersist();

    const savedRestored = (chatIdb.threads || []).find((t) => t.id === 'thr_restored');
    assert.equal(savedRestored?.messages[0]?.attachmentPreviewUrl, png);
    assert.equal(chatIdb.overlay?.thr_restored?.[0]?.attachmentPreviewUrl, png);
    resetInMemoryChatTombstonesForGeneration('G2:2');
  });
});

test('R24 P0-R23-02: single ScholarOSDB tx abort does not advance write revision or revert scratchpad on next settings edit', async () => {
  await withR24Env(async ({ store, setAbortNextProfileIdbPut }) => {
    const base = createSeedData();
    base.scratchpad = 'ORIGINAL';
    base.settings.userName = 'Anh';
    base.updatedAt = '2026-12-20T10:00:00.000Z';
    assert.equal(await saveLocalDataWithStatus(base, { replaceAll: true }), 'saved');
    const rev1 = await readDurableProfileWriteRevision();
    assert.equal(rev1, 1);

    // Edit scratchpad while ONE IDB tx aborts -> MUST report blocked and NOT advance revision
    const editScratch = structuredClone(base);
    editScratch.scratchpad = 'IMPORTANT new text';
    editScratch.updatedAt = '2026-12-20T10:01:00.000Z';
    setAbortNextProfileIdbPut(true);
    assert.equal(
      await saveLocalDataWithStatus(editScratch, { baseData: base, baseWriteRevision: rev1 }),
      'blocked'
    );
    assert.equal(await readDurableProfileWriteRevision(), rev1, 'Revision must NOT advance on IDB abort');

    // Simulate reload: LS is strictly fresher than stale IDB -> pickFresherDurableProfile picks LS
    const lsSnap = JSON.parse(store.get(LS_KEY) || 'null');
    const idbSnap = await loadFromIndexedDBStrict();
    const picked = pickFresherDurableProfile(idbSnap.data, lsSnap);
    assert.equal(picked.idbStale, true);
    assert.equal(picked.data?.scratchpad, 'IMPORTANT new text');

    // Next unrelated name edit merges cleanly against fresher durable state -> preserves IMPORTANT new text!
    const editName = structuredClone(picked.data!);
    editName.settings.userName = 'Renamed';
    editName.updatedAt = '2026-12-20T10:02:00.000Z';
    assert.equal(
      await saveLocalDataWithStatus(editName, { baseData: idbSnap.data, baseWriteRevision: rev1 }),
      'saved'
    );
    const finalIdb = await loadFromIndexedDBStrict();
    assert.equal(finalIdb.data?.scratchpad, 'IMPORTANT new text');
    assert.equal(finalIdb.data?.settings.userName, 'Renamed');
    assert.equal(await readDurableProfileWriteRevision(), 2);
  });
});

test('R24 P1-R23-01: stale follow-up after deletion never resurrects pre-deletion PNG messages', async () => {
  const png =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  await withR24Env(async () => {
    const deletedAtMs = Date.parse('2026-12-20T10:02:00.000Z');
    const staleMsg = {
      id: 'm_deleted_png',
      role: 'user' as const,
      content: 'Deleted PNG',
      timestamp: '10:01',
      createdAt: '2026-12-20T10:01:00.000Z',
      attachmentPreviewUrl: png,
    };
    const newFollowUp = {
      id: 'm_after_delete',
      role: 'user' as const,
      content: 'Follow-up after delete',
      timestamp: '10:03',
      createdAt: '2026-12-20T10:03:00.000Z',
    };
    const tombstones = {
      generationKey: 'G1:1',
      deletedThreads: { thr_shared: deletedAtMs },
      resetAllBeforeMs: 0,
    };

    const staleIncomingThread: ChatThread = {
      id: 'thr_shared',
      title: 'Deleted thread',
      domain: 'it',
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-20T10:03:00.000Z',
      messages: [staleMsg, newFollowUp],
    };

    const mergedChat = mergeChatThreadsWithDurable(null, [staleIncomingThread], tombstones);
    assert.deepEqual(
      mergedChat[0]?.messages.map((m) => m.id),
      ['m_after_delete']
    );
    assert.equal(mergedChat[0]?.messages[0]?.attachmentPreviewUrl, undefined);

    const mergedOverlay = mergeOverlayMapsWithDurable(
      { thr_shared: [staleMsg] },
      { thr_shared: [staleMsg, newFollowUp] },
      tombstones
    );
    assert.deepEqual(
      mergedOverlay.thr_shared.map((m) => m.id),
      ['m_after_delete']
    );
  });
});

test('R24 P1-R23-02: Clean Slate from stale tab preserves newer durable settings from another tab', async () => {
  await withR24Env(async ({ store }) => {
    const initial = createSeedData();
    initial.settings.userName = 'Anh';
    initial.scratchpad = 'Old scratchpad';
    initial.updatedAt = '2026-12-20T10:00:00.000Z';
    assert.equal(await saveLocalDataWithStatus(initial, { replaceAll: true }), 'saved');

    // Tab A updates userName
    const fromA = structuredClone(initial);
    fromA.settings.userName = 'Preserve me';
    fromA.updatedAt = '2026-12-20T10:01:00.000Z';
    assert.equal(
      await saveLocalDataWithStatus(fromA, { baseData: initial, baseWriteRevision: 1 }),
      'saved'
    );

    // Stale Tab B executes Clean Slate carrying stale userName = 'Anh'
    const staleClean = structuredClone(initial);
    staleClean.scratchpad = '';
    staleClean.notes = [];
    let committedName: string | null = null;
    assert.equal(
      await saveLocalDataWithStatus(staleClean, {
        replaceAll: true,
        preserveDurableSettings: true,
        onCommitted: ({ data }) => {
          committedName = data.settings.userName;
        },
      }),
      'saved'
    );

    assert.equal(committedName, 'Preserve me');
    const idbAfter = await loadFromIndexedDBStrict();
    assert.equal(idbAfter.data?.settings.userName, 'Preserve me');
    assert.equal(idbAfter.data?.scratchpad, '');
    assert.equal((idbAfter.data?.notes || []).length, 0);
    const lsAfter = JSON.parse(store.get(LS_KEY) || '{}') as typeof initial;
    assert.equal(lsAfter.settings.userName, 'Preserve me');
  });
});
