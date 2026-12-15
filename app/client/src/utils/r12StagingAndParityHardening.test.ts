import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import {
  ACTIVE_GENERATION_LS_KEY,
  canPersist,
  getBootState,
  getGenerationState,
  initializeStorageBoot,
  isCurrentGenerationAuthoritative,
  markRecoveryRequired,
  resetBootStateForTests,
  setActiveDriverForTests,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  PENDING_RESTORE_JOURNAL_KEY,
  RESTORE_LEASE_LS_KEY,
  type PendingRestoreJournal,
} from '../storage/restoreJournal';
import {
  buildFullScholarOSBackupPayloadAsync,
  buildScholarOSBackupPayload,
  exportScholarOSBackupAsync,
  restoreScholarOSBackup,
  validateBackupFile,
  validateBackupFileAsync,
} from './backupStorage';
import { CHAT_THREADS_KEY, hydrateChatThreadsFromIDBStrict, saveChatThreads } from './chatStorage';
import { LS_KEY, saveLocalData } from './storage';
import { makeValidTestPngDataUrl } from './testPngFixture';

async function withR12Env<T>(
  opts: { failChatRead?: boolean },
  fn: (env: { store: Map<string, string>; dispatched: string[] }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const dispatched: string[] = [];
  const g = globalThis as Record<string, unknown>;
  const prevWindow = g.window;

  const winObj: Record<string, unknown> = {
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
    dispatchEvent: (ev: { type?: string }) => {
      if (ev?.type) dispatched.push(ev.type);
      return true;
    },
  };
  if (opts.failChatRead) {
    winObj.indexedDB = {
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
              return {
                objectStore() {
                  return {
                    get() {
                      const gReq: Record<string, unknown> = {
                        error: new Error('Simulated IDB chat read failure'),
                        onerror: null,
                        onsuccess: null,
                      };
                      queueMicrotask(() => (gReq.onerror as (() => void) | null)?.());
                      return gReq;
                    },
                  };
                },
              };
            },
          };
          (req.onsuccess as (() => void) | null)?.();
        });
        return req;
      },
    };
  }
  g.window = winObj;

  try {
    return await fn({ store, dispatched });
  } finally {
    resetBootStateForTests();
    if (prevWindow === undefined) {
      delete g.window;
    } else {
      g.window = prevWindow;
    }
  }
}

test('R12 P0-R11-01 & P0-R11-02: Staging write exclusion blocks Tab B autosave & strict chat read error blocks overwrite', async () => {
  await withR12Env({}, async ({ store }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const stagedNew = createSeedData();
    stagedNew.scratchpad = 'STAGED NEW PROFILE';
    store.set(LS_KEY, JSON.stringify(stagedNew));

    const tabBEdit = createSeedData();
    tabBEdit.scratchpad = 'STALE TAB B EDIT';

    // 1) Active WAL journal in staging window (G1 still active) blocks ordinary saveLocalData
    const pendingWal: PendingRestoreJournal = {
      status: 'in_progress',
      startedAt: new Date().toISOString(),
      expectedGeneration: 'G1',
      expectedRevision: 1,
      restoreScope: 'full_profile',
      ownerTabId: 'tab_a_restorer',
      heartbeatAt: Date.now() - 20_000,
      localStorageSnapshot: [[LS_KEY, JSON.stringify(tabBEdit)]],
    };
    await driver.put('journal', PENDING_RESTORE_JOURNAL_KEY, pendingWal);
    assert.equal(await saveLocalData(tabBEdit), false);
    assert.equal((JSON.parse(store.get(LS_KEY)!) as typeof stagedNew).scratchpad, 'STAGED NEW PROFILE');
    await driver.delete('journal', PENDING_RESTORE_JOURNAL_KEY);

    // 2) Active external LS lease immediately disables synchronous canPersist() and saveLocalData()
    store.set(
      RESTORE_LEASE_LS_KEY,
      JSON.stringify({ ownerTabId: 'tab_a_restorer', updatedAt: Date.now(), expiresAt: Date.now() + 5000 })
    );
    assert.equal(canPersist(), false);
    assert.equal(await saveLocalData(tabBEdit), false);
    store.delete(RESTORE_LEASE_LS_KEY);
    assert.equal(canPersist(), true);

    // 3) Exclusive Web Lock held by Tab A blocks shared ordinary persist lock in Tab B
    const navDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        locks: {
          async request(
            _name: string,
            opts: { mode?: string; ifAvailable?: boolean },
            cb: (lock: unknown) => Promise<unknown>
          ) {
            if (opts.mode === 'shared' && opts.ifAvailable) {
              return cb(null);
            }
            return cb({ name: _name });
          },
        },
      },
    });
    try {
      assert.equal(await saveLocalData(tabBEdit), false);
      assert.equal((JSON.parse(store.get(LS_KEY)!) as typeof stagedNew).scratchpad, 'STAGED NEW PROFILE');
    } finally {
      if (navDesc) Object.defineProperty(globalThis, 'navigator', navDesc);
      else delete (globalThis as Record<string, unknown>).navigator;
    }
  });

  // P0-R11-02: Failed chat IDB hydration returns ok:false & recovery fences saveChatThreads()
  await withR12Env({ failChatRead: true }, async ({ store }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    store.set(CHAT_THREADS_KEY, JSON.stringify([{ id: 'existing', title: 'Keep', domain: 'it', createdAt: '', updatedAt: '', messages: [] }]));
    const strictChat = await hydrateChatThreadsFromIDBStrict();
    assert.equal(strictChat.ok, false);

    markRecoveryRequired(strictChat.error || 'IDB chat read failed');
    saveChatThreads([{ id: 'compacted_overwrite', title: 'Bad', domain: 'it', createdAt: '', updatedAt: '', messages: [] }]);
    assert.equal((JSON.parse(store.get(CHAT_THREADS_KEY)!) as Array<{ id: string }>)[0].id, 'existing');
  });
});

test('R12 P1-R11-01 & P1-R11-02: Stale LS generation marker reconciles upward to IDB & missing IDB enters recovery boot', async () => {
  // P1-R11-01: IDB is G3 while LS marker lagged behind at G2 -> no G3->G2 regression, LS heals to G3!
  await withR12Env({}, async ({ store, dispatched }) => {
    const driver = new MemoryStorageDriver();
    await driver.put('meta', 'generations', {
      id: 'generations',
      activeGeneration: 'G3',
      revision: 3,
      updatedAt: new Date().toISOString(),
      schemaVersion: 4,
    });
    store.set(
      ACTIVE_GENERATION_LS_KEY,
      JSON.stringify({ activeGeneration: 'G2', revision: 2, updatedAt: '2026-12-14T00:00:00.000Z' })
    );

    setActiveDriverForTests(driver);
    await initializeStorageBoot();
    assert.deepEqual(getGenerationState(), { activeGeneration: 'G3', activeRevision: 3 });
    assert.equal(JSON.parse(store.get(ACTIVE_GENERATION_LS_KEY)!).revision, 3);

    // Re-inject stale G2 LS marker during live session and verify saveLocalData self-heals instead of regressing!
    store.set(
      ACTIVE_GENERATION_LS_KEY,
      JSON.stringify({ activeGeneration: 'G2', revision: 2, updatedAt: '2026-12-14T00:00:00.000Z' })
    );
    const p = createSeedData();
    p.scratchpad = 'EDIT SHOULD SAVE AT G3';
    assert.equal(await isCurrentGenerationAuthoritative(), true);
    assert.equal(await saveLocalData(p), true);
    assert.equal(dispatched.includes('scholaros:core-generation-changed'), false);
    assert.equal(JSON.parse(store.get(ACTIVE_GENERATION_LS_KEY)!).revision, 3);
    assert.equal((JSON.parse(store.get(LS_KEY)!) as typeof p).scratchpad, 'EDIT SHOULD SAVE AT G3');
  });

  // P1-R11-02: Missing IndexedDB API in real browser -> boot enters recovery, never editable degraded app
  await withR12Env({}, async () => {
    const boot = await initializeStorageBoot();
    assert.equal(boot.status, 'recovery');
    assert.equal(getBootState(), 'recovery');
    assert.equal(canPersist(), false);
  });
});

test('R12 P1-R11-03, P1-R11-04 & P2-R11-01: Async export/import Image.decode parity, legacy inline media check & mandatory v3 manifest fields', async () => {
  const realPng = makeValidTestPngDataUrl(1500, 'r12-parity');
  const mediaProfile = createSeedData();
  mediaProfile.notes = [
    {
      id: 'n-r12',
      title: 'Image Note',
      content: realPng,
      domain: 'it',
      tags: ['parity'],
      pinned: false,
      createdAt: '2026-12-15T00:00:00.000Z',
      updatedAt: '2026-12-15T00:00:00.000Z',
      nextReviewDate: '2026-12-20',
    },
  ];

  // P1-R11-03: Simulate browser Image.decode() failing -> both Quick & Full async exports must reject!
  const g = globalThis as Record<string, unknown>;
  const prevImage = g.Image;
  await withR12Env({}, async () => {
    g.Image = class FailingDecodeImage {
      naturalWidth = 0;
      naturalHeight = 0;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_v: string) {
        queueMicrotask(() => this.onerror?.());
      }
      decode() {
        return Promise.reject(new Error('Simulated corrupt image pixels'));
      }
    };
    try {
      await assert.rejects(
        () => exportScholarOSBackupAsync(mediaProfile, { mode: 'quick' }),
        /không thể giải mã/i
      );
      await assert.rejects(
        () => buildFullScholarOSBackupPayloadAsync(mediaProfile),
        /không thể giải mã/i
      );
    } finally {
      if (prevImage === undefined) delete g.Image;
      else g.Image = prevImage;
    }
  });

  // P1-R11-04: Legacy ScholarData import with invalid inline image Data URL must be rejected
  const legacyPoison = createSeedData();
  legacyPoison.notes = [
    {
      id: 'n-legacy-poison',
      title: 'Legacy Poison',
      content: 'data:image/png;base64,SGVsbG8=',
      domain: 'it',
      tags: ['legacy'],
      pinned: false,
      createdAt: '2026-12-15T00:00:00.000Z',
      updatedAt: '2026-12-15T00:00:00.000Z',
      nextReviewDate: '2026-12-20',
    },
  ];
  assert.equal(validateBackupFile(JSON.stringify(legacyPoison)).valid, false);
  assert.equal((await validateBackupFileAsync(JSON.stringify(legacyPoison))).valid, false);

  // P2-R11-01: Schema v3 requires explicit mimeType, sha256, and omitted===false in mediaManifest
  const full = await buildFullScholarOSBackupPayloadAsync(mediaProfile);
  assert.equal(validateBackupFile(JSON.stringify(full)).valid, true);

  for (const field of ['mimeType', 'sha256', 'omitted'] as const) {
    const brokenManifest = structuredClone(full);
    delete brokenManifest.mediaManifest![0][field];
    assert.equal(
      validateBackupFile(JSON.stringify(brokenManifest)).valid,
      false,
      `Deleting mediaManifest[0].${field} must fail schema v3 validation`
    );
  }
});
