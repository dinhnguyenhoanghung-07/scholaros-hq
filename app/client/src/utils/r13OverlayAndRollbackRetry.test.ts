import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import {
  EXTERNAL_RESTORE_STATE_EVENT,
  canPersist,
  initializeStorageBoot,
  isExternalRestoreActive,
  resetBootStateForTests,
  setActiveDriverForTests,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  PENDING_RESTORE_JOURNAL_KEY,
  RESTORE_LEASE_LS_KEY,
  type PendingRestoreJournal,
} from '../storage/restoreJournal';
import type { ChatThreadMessage } from '../types';
import { LS_KEY, saveLocalData } from './storage';
import { makeValidTestPngDataUrl } from './testPngFixture';
import {
  TUTOR_OVERLAY_STORAGE_KEY,
  clearAllTutorOverlay,
  deleteTutorOverlayThread,
  getTutorOverlaySnapshot,
  hydrateTutorOverlayFromIDBStrict,
  mergeAndSortThreadMessages,
  resetTutorOverlayCacheForTests,
  updateTutorOverlayThread,
  type OverlayMap,
} from './tutorOverlayStore';

async function withR13BrowserEnv<T>(
  initialOverlayIdb: OverlayMap | null,
  fn: (env: {
    store: Map<string, string>;
    overlayIdbBox: { value: OverlayMap | null };
    listeners: Map<string, Array<(e: unknown) => void>>;
    events: Array<{ type: string; detail?: unknown }>;
  }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const overlayIdbBox: { value: OverlayMap | null } = {
    value: initialOverlayIdb ? structuredClone(initialOverlayIdb) : null,
  };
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
    indexedDB: {
      open() {
        const req: Record<string, unknown> = {
          result: undefined,
          onsuccess: null,
          onerror: null,
          onupgradeneeded: null,
        };
        queueMicrotask(() => {
          req.result = {
            objectStoreNames: { contains: () => true },
            createObjectStore: () => ({}),
            transaction() {
              const tx: Record<string, unknown> = {
                error: null,
                oncomplete: null,
                onerror: null,
                onabort: null,
              };
              return {
                objectStore() {
                  return {
                    get() {
                      const gReq: Record<string, unknown> = {
                        result: undefined,
                        error: null,
                        onsuccess: null,
                        onerror: null,
                      };
                      queueMicrotask(() => {
                        gReq.result = overlayIdbBox.value
                          ? structuredClone(overlayIdbBox.value)
                          : undefined;
                        (gReq.onsuccess as (() => void) | null)?.();
                      });
                      return gReq;
                    },
                    put(val: unknown) {
                      queueMicrotask(() => {
                        overlayIdbBox.value = structuredClone(val) as OverlayMap;
                        (tx.oncomplete as (() => void) | null)?.();
                      });
                    },
                    delete() {
                      queueMicrotask(() => {
                        overlayIdbBox.value = null;
                        (tx.oncomplete as (() => void) | null)?.();
                      });
                    },
                  };
                },
                set oncomplete(cb: (() => void) | null) {
                  tx.oncomplete = cb;
                },
                get oncomplete() {
                  return tx.oncomplete as (() => void) | null;
                },
                set onerror(cb: (() => void) | null) {
                  tx.onerror = cb;
                },
                get onerror() {
                  return tx.onerror as (() => void) | null;
                },
                set onabort(cb: (() => void) | null) {
                  tx.onabort = cb;
                },
                get onabort() {
                  return tx.onabort as (() => void) | null;
                },
              };
            },
          };
          (req.onsuccess as (() => void) | null)?.();
        });
        return req;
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
    return await fn({ store, overlayIdbBox, listeners, events });
  } finally {
    resetTutorOverlayCacheForTests();
    resetBootStateForTests();
    if (prevWindow === undefined) {
      delete g.window;
    } else {
      g.window = prevWindow;
    }
  }
}

test('R13 P0-R12-01: Strict overlay hydration populates memoryCache on reload & follow-up never strips full PNG', async () => {
  const realPng = makeValidTestPngDataUrl(8000, 'r13-tutor-attachment');
  const threadId = 'thr_r13_png';
  const fullFirstMsg: ChatThreadMessage = {
    id: 'msg_png_1',
    role: 'user',
    content: 'Explain this PNG circuit',
    timestamp: '09:00',
    createdAt: '2026-12-15T00:00:00.000Z',
    attachmentPreviewUrl: realPng,
    pastedImages: [realPng],
  };
  const compactedFirstMsg: ChatThreadMessage = {
    id: 'msg_png_1',
    role: 'user',
    content: 'Explain this PNG circuit',
    timestamp: '09:00',
    createdAt: '2026-12-15T00:00:00.000Z',
    attachmentPreviewUrl: undefined,
    pastedImages: undefined,
  };

  // Non-destructive merge check: merging compacted copy onto full copy keeps full PNG!
  const merged = mergeAndSortThreadMessages([fullFirstMsg], [compactedFirstMsg]);
  assert.equal(merged[0].attachmentPreviewUrl, realPng);
  assert.deepEqual(merged[0].pastedImages, [realPng]);

  await withR13BrowserEnv({ [threadId]: [fullFirstMsg] }, async ({ store, overlayIdbBox }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    // Put compacted overlay in localStorage while IDB holds full PNG -> reload reset -> hydrate!
    store.set(TUTOR_OVERLAY_STORAGE_KEY, JSON.stringify({ [threadId]: [compactedFirstMsg] }));
    resetTutorOverlayCacheForTests();

    const strictHydrated = await hydrateTutorOverlayFromIDBStrict();
    assert.equal(strictHydrated.ok, true);
    assert.equal(
      getTutorOverlaySnapshot()[threadId][0].attachmentPreviewUrl,
      realPng
    );

    // Send normal follow-up message after reload -> full PNG MUST survive in memoryCache & IDB!
    updateTutorOverlayThread(threadId, (prev) => [
      ...prev,
      {
        id: 'msg_followup_2',
        role: 'user',
        content: 'Follow-up question',
        timestamp: '09:01',
        createdAt: '2026-12-15T00:00:05.000Z',
      },
    ]);
    await new Promise((r) => setTimeout(r, 20));

    assert.equal(overlayIdbBox.value?.[threadId]?.length, 2);
    assert.equal(overlayIdbBox.value?.[threadId]?.[0]?.attachmentPreviewUrl, realPng);
    assert.deepEqual(overlayIdbBox.value?.[threadId]?.[0]?.pastedImages, [realPng]);
  });
});

test('R13 P0-R12-02 & P1-R12-01: Restore exclusion blocks overlay writes & external lock signals safe retry after rollback', async () => {
  const stagedPng = makeValidTestPngDataUrl(6000, 'r13-staged-overlay');
  const threadId = 'thr_staged';
  const stagedOverlay: OverlayMap = {
    [threadId]: [
      {
        id: 'msg_staged',
        role: 'assistant',
        content: 'Restored diagram',
        timestamp: '09:00',
        createdAt: '2026-12-15T00:00:00.000Z',
        illustrationUrl: stagedPng,
      },
    ],
  };

  await withR13BrowserEnv(stagedOverlay, async ({ store, overlayIdbBox, listeners, events }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    // 1) Simulate Tab A active restore lease in localStorage -> storage event activates external block
    store.set(
      RESTORE_LEASE_LS_KEY,
      JSON.stringify({ ownerTabId: 'tab_a_restorer', updatedAt: Date.now(), expiresAt: Date.now() + 5000 })
    );
    for (const cb of listeners.get('storage') || []) {
      cb({ key: RESTORE_LEASE_LS_KEY, newValue: store.get(RESTORE_LEASE_LS_KEY) });
    }
    assert.equal(isExternalRestoreActive(), true);
    assert.ok(events.some((e) => e.type === EXTERNAL_RESTORE_STATE_EVENT && (e.detail as { active?: boolean })?.active === true));

    // Overlay mutations in Tab B MUST be fenced while restore lease is held
    updateTutorOverlayThread(threadId, () => []);
    deleteTutorOverlayThread(threadId);
    clearAllTutorOverlay();
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(overlayIdbBox.value?.[threadId]?.[0]?.illustrationUrl, stagedPng);

    // 2) Even if lease clears, active WAL + exclusive Web Lock still blocks overlay & profile writes
    store.delete(RESTORE_LEASE_LS_KEY);
    for (const cb of listeners.get('storage') || []) {
      cb({ key: RESTORE_LEASE_LS_KEY, newValue: null });
    }
    const wal: PendingRestoreJournal = {
      status: 'in_progress',
      startedAt: new Date().toISOString(),
      expectedGeneration: 'G1',
      expectedRevision: 1,
      restoreScope: 'full_profile',
      ownerTabId: 'tab_a_restorer',
      localStorageSnapshot: [],
    };
    await driver.put('journal', PENDING_RESTORE_JOURNAL_KEY, wal);
    updateTutorOverlayThread(threadId, () => []);
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(overlayIdbBox.value?.[threadId]?.[0]?.illustrationUrl, stagedPng);

    // Pending edit during failed restore is blocked safely while WAL exists, then succeeds on rollback to G1!
    const editProfile = createSeedData();
    editProfile.scratchpad = 'EDIT DURING RESTORE';
    assert.equal(await saveLocalData(editProfile), false);

    // Simulate Tab A rollback completion -> WAL cleared, generation still G1 -> retry saves!
    await driver.delete('journal', PENDING_RESTORE_JOURNAL_KEY);
    assert.equal(canPersist(), true);
    assert.equal(await saveLocalData(editProfile), true);
    assert.equal((JSON.parse(store.get(LS_KEY)!) as typeof editProfile).scratchpad, 'EDIT DURING RESTORE');
  });
});
