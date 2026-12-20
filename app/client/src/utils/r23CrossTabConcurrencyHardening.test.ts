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
} from '../storage/mediaSyncState';
import type { ChatThread } from '../types';
import { buildFullScholarOSBackupPayloadAsync } from './backupStorage';
import {
  CHAT_THREADS_KEY,
  flushPendingChatThreadsPersist,
  markChatThreadDeleted,
  mergeChatThreadsWithDurable,
  resetChatPersistStateForTests,
  saveChatThreads,
} from './chatStorage';
import { loadChatTombstonesDurable } from './chatTombstones';
import { ProfileAutosaveCoordinator } from './profileAutosaveCoordinator';
import {
  LS_KEY,
  loadFromIndexedDBStrict,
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withR23Env<T>(
  fn: (env: {
    store: Map<string, string>;
    chatIdb: { threads: ChatThread[] | null; overlay: OverlayMap | null };
    profileIdb: { primary: unknown };
    setMediaSyncBlocked: (blocked: boolean) => void;
    heldLocks: Set<string>;
  }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const chatIdb = {
    threads: null as ChatThread[] | null,
    overlay: null as OverlayMap | null,
  };
  const profileIdb = { primary: null as unknown };
  const pendingMarkers = new Map<string, unknown>();
  const completedMarkers = new Map<string, unknown>();
  const heldLocks = new Set<string>();
  let mediaSyncBlocked = false;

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
      } = {
        result: null,
        onblocked: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      };

      queueMicrotask(() => {
        if (isMediaSyncDb && mediaSyncBlocked) {
          req.onblocked?.();
          return;
        }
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
                  if (pendingOps === 0 && !completed) {
                    completed = true;
                    queueMicrotask(() => tx.oncomplete?.());
                  }
                };
                const makeReq = (result: unknown) => {
                  const r: {
                    result: unknown;
                    onsuccess: (() => void) | null;
                    onerror: (() => void) | null;
                  } = {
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
                    if (isMediaSyncDb && markerMap && key !== undefined) {
                      markerMap.delete(key);
                    } else if (isProfileDb) {
                      profileIdb.primary = null;
                    } else if (name === CHAT_THREADS_IDB_STORE) {
                      chatIdb.threads = null;
                    } else if (name === OVERLAY_IDB_STORE) {
                      chatIdb.overlay = null;
                    }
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
          name: string,
          opts: { mode?: string; ifAvailable?: boolean },
          cb: (lock: object | null) => Promise<unknown>
        ) => {
          if (opts?.ifAvailable && heldLocks.has(name)) {
            return cb(null);
          }
          return cb({ name, mode: opts?.mode || 'exclusive' });
        },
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
      setMediaSyncBlocked: (b) => {
        mediaSyncBlocked = b;
      },
      heldLocks,
    });
  } finally {
    resetChatPersistStateForTests();
    resetTutorOverlayCacheForTests();
    resetBootStateForTests();
    if (prevWindow === undefined) delete g.window;
    else g.window = prevWindow;
    if (prevNavigator === undefined) delete (g as { navigator?: unknown }).navigator;
    else {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: prevNavigator,
      });
    }
  }
}

test('R23 P0-R22-01: stale Tab B saving separate thread preserves Tab A committed PNG thread in chat & overlay', async () => {
  const pngA =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  await withR23Env(async ({ store, chatIdb }) => {
    const threadA: ChatThread = {
      id: 'thr_a',
      title: 'Image question from A',
      domain: 'it',
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-20T10:01:00.000Z',
      messages: [
        {
          id: 'm_a1',
          role: 'user',
          content: 'Image question from A',
          timestamp: '10:01',
          createdAt: '2026-12-20T10:01:00.000Z',
          attachmentPreviewUrl: pngA,
        },
      ],
    };

    // Tab A commits PNG thread to both durable stores
    saveChatThreads([threadA]);
    updateTutorOverlayThread('thr_a', () => threadA.messages);
    await flushPendingChatThreadsPersist();
    await flushPendingTutorOverlayPersist();

    // Simulate stale Tab B whose in-memory state knows only thr_b (missing thr_a!)
    const threadB: ChatThread = {
      id: 'thr_b',
      title: 'Follow-up from B',
      domain: 'it',
      createdAt: '2026-12-20T10:02:00.000Z',
      updatedAt: '2026-12-20T10:02:00.000Z',
      messages: [
        {
          id: 'm_b1',
          role: 'user',
          content: 'Follow-up from B',
          timestamp: '10:02',
          createdAt: '2026-12-20T10:02:00.000Z',
        },
      ],
    };

    saveChatThreads([threadB]);
    updateTutorOverlayThread('thr_b', () => threadB.messages);
    await flushPendingChatThreadsPersist();
    await flushPendingTutorOverlayPersist();

    const persistedIds = (chatIdb.threads || []).map((t) => t.id).sort();
    assert.deepEqual(persistedIds, ['thr_a', 'thr_b']);
    const savedA = (chatIdb.threads || []).find((t) => t.id === 'thr_a');
    assert.equal(savedA?.messages[0]?.attachmentPreviewUrl, pngA);

    const lsThreads = JSON.parse(store.get(CHAT_THREADS_KEY) || '[]') as ChatThread[];
    assert.deepEqual(
      lsThreads.map((t) => t.id).sort(),
      ['thr_a', 'thr_b']
    );

    const backup = await buildFullScholarOSBackupPayloadAsync(createSeedData());
    assert.equal(backup.backupMode, 'full');
    assert.equal(backup.omittedMediaCount, 0);
  });
});

test('R23 P0-R22-01: shared conversation merge preserves PNG & text, and explicit tombstone deletes cleanly', async () => {
  const pngA =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  await withR23Env(async ({ chatIdb }) => {
    const baseMsg = {
      id: 'm_base',
      role: 'user' as const,
      content: 'Shared baseline chat',
      timestamp: '10:00',
      createdAt: '2026-12-20T10:00:00.000Z',
    };
    const msgA = {
      id: 'm_a_png',
      role: 'user' as const,
      content: 'Shared PNG from A',
      timestamp: '10:01',
      createdAt: '2026-12-20T10:01:00.000Z',
      attachmentPreviewUrl: pngA,
    };
    const msgB = {
      id: 'm_b_text',
      role: 'user' as const,
      content: 'Shared follow-up from B',
      timestamp: '10:02',
      createdAt: '2026-12-20T10:02:00.000Z',
    };

    const durableThread: ChatThread = {
      id: 'thr_shared',
      title: 'Shared thread',
      domain: 'it',
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-20T10:01:00.000Z',
      messages: [baseMsg, msgA],
    };
    const staleBThread: ChatThread = {
      id: 'thr_shared',
      title: 'Shared thread',
      domain: 'it',
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-20T10:02:00.000Z',
      messages: [baseMsg, msgB],
    };

    const emptyTs = { generationKey: 'G1:1', deletedThreads: {}, resetAllBeforeMs: 0 };
    const mergedChat = mergeChatThreadsWithDurable([durableThread], [staleBThread], emptyTs);
    assert.equal(mergedChat.length, 1);
    assert.deepEqual(
      mergedChat[0].messages.map((m) => m.id),
      ['m_base', 'm_a_png', 'm_b_text']
    );
    assert.equal(mergedChat[0].messages[1].attachmentPreviewUrl, pngA);

    const mergedOverlay = mergeOverlayMapsWithDurable(
      { thr_shared: [baseMsg, msgA] },
      { thr_shared: [baseMsg, msgB] },
      emptyTs
    );
    assert.deepEqual(
      mergedOverlay.thr_shared.map((m) => m.id),
      ['m_base', 'm_a_png', 'm_b_text']
    );

    // Explicit deletion tombstone removes thr_shared durably and blocks stale resurrection
    saveChatThreads(mergedChat);
    await flushPendingChatThreadsPersist();
    markChatThreadDeleted('thr_shared');
    deleteTutorOverlayThread('thr_shared');
    saveChatThreads([
      {
        id: 'thr_new',
        title: 'Cuộc trò chuyện mới ✨',
        domain: 'it',
        createdAt: new Date(Date.now() + 50).toISOString(),
        updatedAt: new Date(Date.now() + 50).toISOString(),
        messages: [],
      },
    ]);
    await flushPendingChatThreadsPersist();

    const tombstones = await loadChatTombstonesDurable();
    assert.ok(typeof tombstones.deletedThreads.thr_shared === 'number');
    assert.equal(
      (chatIdb.threads || []).some((t) => t.id === 'thr_shared'),
      false,
      'Deleted thread must not be resurrected by stale durable merge'
    );
  });
});

test('R23 P0-R22-02: durable profile write revision + 3-way reconciliation preserves Tab A scratchpad and Tab B name edit', async () => {
  await withR23Env(async ({ store }) => {
    const base = createSeedData();
    base.scratchpad = 'Shared baseline';
    base.settings.userName = 'Anh';
    base.updatedAt = '2026-12-20T10:00:00.000Z';

    assert.equal(
      await saveLocalDataWithStatus(base, { replaceAll: true }),
      'saved'
    );
    const rev0 = await readDurableProfileWriteRevision();
    assert.equal(rev0, 1);

    // Tab A updates scratchpad
    const editA = structuredClone(base);
    editA.scratchpad = 'Saved note from A';
    editA.notes = [
      ...base.notes,
      {
        id: 'note_from_a',
        title: 'Note A',
        content: 'Body A',
        domain: 'it',
        tags: [],
        pinned: false,
        createdAt: '2026-12-20',
        updatedAt: '2026-12-20',
      },
    ];
    editA.updatedAt = '2026-12-20T10:01:00.000Z';
    assert.equal(
      await saveLocalDataWithStatus(editA, { baseData: base, baseWriteRevision: rev0 }),
      'saved'
    );
    const revA = await readDurableProfileWriteRevision();
    assert.equal(revA, 2);

    // Stale Tab B only knows `base` & `rev0`, edits userName + adds its own note
    let reconciledSeen = false;
    const coordB2 = new ProfileAutosaveCoordinator({
      debounceMs: 0,
      onReconciledCommit: (committed) => {
        reconciledSeen =
          committed.scratchpad === 'Saved note from A' &&
          committed.settings.userName === 'New name from B';
      },
    });
    coordB2.setCommittedBase(base, rev0);

    const editB = structuredClone(base);
    editB.settings.userName = 'New name from B';
    editB.notes = [
      ...base.notes,
      {
        id: 'note_from_b',
        title: 'Note B',
        content: 'Body B',
        domain: 'it',
        tags: [],
        pinned: false,
        createdAt: '2026-12-20',
        updatedAt: '2026-12-20',
      },
    ];
    editB.updatedAt = '2026-12-20T10:02:00.000Z';

    coordB2.recordEdit(editB, { immediate: true });
    await sleep(60);

    assert.equal(reconciledSeen, true, 'Coordinator must notify Tab B of reconciled merge');
    const idbAfter = await loadFromIndexedDBStrict();
    assert.equal(idbAfter.ok, true);
    assert.equal(idbAfter.data?.scratchpad, 'Saved note from A');
    assert.equal(idbAfter.data?.settings.userName, 'New name from B');
    const noteIds = (idbAfter.data?.notes || []).map((n) => n.id);
    assert.equal(noteIds.includes('note_from_a'), true);
    assert.equal(noteIds.includes('note_from_b'), true);

    const lsAfter = JSON.parse(store.get(LS_KEY) || '{}') as typeof base;
    assert.equal(lsAfter.scratchpad, 'Saved note from A');
    assert.equal(lsAfter.settings.userName, 'New name from B');

    // Intentional replaceAll (Clean Slate reset) clears scratchpad & notes without resurrecting
    const clean = structuredClone(idbAfter.data!);
    clean.scratchpad = '';
    clean.notes = [];
    assert.equal(
      await saveLocalDataWithStatus(clean, { replaceAll: true }),
      'saved'
    );
    const afterReset = await loadFromIndexedDBStrict();
    assert.equal(afterReset.data?.scratchpad, '');
    assert.equal((afterReset.data?.notes || []).length, 0);
  });
});

test('R23 P2-R22-02: blocked v1->v2 upgrade with active media cleanup surfaces actionable warning fast and recovers', async () => {
  await withR23Env(async ({ setMediaSyncBlocked }) => {
    setMediaSyncBlocked(true);

    // Announce pending write and commit while IDB marker cleanup stays blocked on v1->v2 upgrade
    announceSharedMediaPending({
      scope: 'chat',
      generationKey: 'G1:1',
      seq: 1,
      hasMedia: true,
    });
    markSharedMediaCommitted({
      scope: 'chat',
      generationKey: 'G1:1',
      seq: 1,
    });
    await sleep(360);

    const startMs = Date.now();
    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /phiên bản cũ|nâng cấp cơ sở dữ liệu|đóng hoặc tải lại/i
    );
    const elapsedMs = Date.now() - startMs;
    assert.ok(elapsedMs < 2500, `Blocked upgrade during cleanup must fail fast, took ${elapsedMs}ms`);

    setMediaSyncBlocked(false);
    await sleep(700);
    const ok = await buildFullScholarOSBackupPayloadAsync(createSeedData());
    assert.equal(ok.backupMode, 'full');
  });
});
