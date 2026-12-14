import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import {
  canPersist,
  getBootState,
  initializeStorageBoot,
  resetBootStateForTests,
  setActiveDriverForTests,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  PENDING_RESTORE_JOURNAL_KEY,
  type PendingRestoreJournal,
} from '../storage/restoreJournal';
import {
  buildFullScholarOSBackupPayloadAsync,
  buildScholarOSBackupPayload,
  computeBackupMediaSha256,
  computeBackupStorageChecksum,
  restoreScholarOSBackup,
  validateBackupFile,
} from './backupStorage';
import { LS_KEY } from './storage';
import { makeValidTestPngDataUrl } from './testPngFixture';

interface R10MockEnvCfg {
  failLegacyWriteOnce?: boolean;
  initialLegacy?: unknown;
  initialChat?: unknown;
  initialOverlay?: unknown;
}

function createR10FakeIdb(cfg: R10MockEnvCfg) {
  const stores = {
    ScholarOSDB: new Map<string, unknown>(),
    chat_threads: new Map<string, unknown>(),
    overlay_threads: new Map<string, unknown>(),
  };
  if (cfg.initialLegacy !== undefined) {
    stores.ScholarOSDB.set('primary', structuredClone(cfg.initialLegacy));
  }
  if (cfg.initialChat !== undefined) {
    stores.chat_threads.set('threads', structuredClone(cfg.initialChat));
  }
  if (cfg.initialOverlay !== undefined) {
    stores.overlay_threads.set('all', structuredClone(cfg.initialOverlay));
  }

  let failLegacyWriteCount = 0;

  return {
    stores,
    indexedDB: {
      open(dbName: string) {
        const req: Record<string, unknown> = {
          result: undefined,
          onsuccess: null,
          onerror: null,
          onupgradeneeded: null,
        };
        queueMicrotask(() => {
          const fakeDb = {
            objectStoreNames: { contains: () => true },
            createObjectStore: () => ({}),
            transaction(storeName: string) {
              const tx: Record<string, unknown> = {
                error: null,
                oncomplete: null,
                onerror: null,
                onabort: null,
              };
              const bucket =
                dbName === 'ScholarOSDB'
                  ? stores.ScholarOSDB
                  : storeName === 'chat_threads'
                    ? stores.chat_threads
                    : stores.overlay_threads;

              return {
                objectStore() {
                  return {
                    get(key: string) {
                      const getReq: Record<string, unknown> = {
                        result: undefined,
                        error: null,
                        onsuccess: null,
                        onerror: null,
                      };
                      queueMicrotask(() => {
                        getReq.result = bucket.has(key)
                          ? structuredClone(bucket.get(key))
                          : undefined;
                        (getReq.onsuccess as (() => void) | null)?.();
                      });
                      return getReq;
                    },
                    put(val: unknown, key: string) {
                      queueMicrotask(() => {
                        if (
                          dbName === 'ScholarOSDB' &&
                          cfg.failLegacyWriteOnce &&
                          failLegacyWriteCount === 1
                        ) {
                          failLegacyWriteCount += 1;
                          tx.error = new Error('Simulated legacy rollback failure');
                          (tx.onerror as (() => void) | null)?.();
                          return;
                        }
                        if (dbName === 'ScholarOSDB' && cfg.failLegacyWriteOnce) {
                          failLegacyWriteCount += 1;
                        }
                        bucket.set(key, structuredClone(val));
                        (tx.oncomplete as (() => void) | null)?.();
                      });
                    },
                    delete(key: string) {
                      queueMicrotask(() => {
                        bucket.delete(key);
                        (tx.oncomplete as (() => void) | null)?.();
                      });
                    },
                  };
                },
                set oncomplete(fn: (() => void) | null) {
                  tx.oncomplete = fn;
                },
                get oncomplete() {
                  return tx.oncomplete as (() => void) | null;
                },
                set onerror(fn: (() => void) | null) {
                  tx.onerror = fn;
                },
                get onerror() {
                  return tx.onerror as (() => void) | null;
                },
                set onabort(fn: (() => void) | null) {
                  tx.onabort = fn;
                },
                get onabort() {
                  return tx.onabort as (() => void) | null;
                },
                get error() {
                  return tx.error;
                },
              };
            },
          };
          req.result = fakeDb;
          (req.onupgradeneeded as (() => void) | null)?.();
          (req.onsuccess as (() => void) | null)?.();
        });
        return req;
      },
    },
  };
}

async function withR10MockBrowser<T>(
  cfg: R10MockEnvCfg,
  fn: (env: { store: Map<string, string>; idb: ReturnType<typeof createR10FakeIdb> }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const idb = createR10FakeIdb(cfg);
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
    indexedDB: idb.indexedDB,
    dispatchEvent: () => true,
  };
  try {
    return await fn({ store, idb });
  } finally {
    resetBootStateForTests();
    if (prevWindow === undefined) {
      delete g.window;
    } else {
      g.window = prevWindow;
    }
  }
}

test('R10 P0-R9-01 & P0-R9-03: Legacy restore rollback/replay preserves chat/overlay media and blocks retry over unresolved WAL', async () => {
  const realPng = makeValidTestPngDataUrl(1500, 'keep-chat-media');
  const oldProfile = createSeedData();
  oldProfile.scratchpad = 'OLD SAFE PROFILE';
  const existingChat = [
    {
      id: 'thr_keep',
      title: 'Thread with real image',
      domain: 'it',
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:00:00.000Z',
      messages: [
        {
          id: 'm1',
          role: 'user',
          content: 'Keep this image',
          timestamp: '10:00',
          createdAt: '2026-12-14T00:00:00.000Z',
          attachmentPreviewUrl: realPng,
          pastedImages: [realPng],
        },
      ],
    },
  ];
  const existingOverlay = {
    thr_keep: [
      {
        id: 'ov1',
        role: 'assistant',
        content: 'Overlay image',
        createdAt: '2026-12-14T00:00:01.000Z',
        illustrationUrl: realPng,
      },
    ],
  };

  const legacyImport = createSeedData();
  legacyImport.scratchpad = 'LEGACY IMPORTED';
  const legacyValidation = validateBackupFile(JSON.stringify(legacyImport));
  assert.equal(legacyValidation.valid, true);
  assert.equal(legacyValidation.formatKind, 'legacy_scholar_data');

  await withR10MockBrowser(
    {
      initialLegacy: oldProfile,
      initialChat: existingChat,
      initialOverlay: existingOverlay,
      failLegacyWriteOnce: true,
    },
    async ({ store, idb }) => {
      const driver = new MemoryStorageDriver();
      setActiveDriverForTests(driver);
      await initializeStorageBoot();
      store.set(LS_KEY, JSON.stringify(oldProfile));

      // Force failure at generation switch after ScholarOSDB rollback fails -> WAL remains armed
      driver.failNextAtomicSwitch = true;
      await assert.rejects(() => restoreScholarOSBackup(legacyValidation, oldProfile));
      assert.equal(getBootState(), 'recovery');
      assert.ok(await driver.get('journal', PENDING_RESTORE_JOURNAL_KEY));

      // P0-R9-03: Immediate retry BEFORE reboot MUST be blocked instead of overwriting WAL!
      const newProfile = createSeedData();
      newProfile.scratchpad = 'RETRY OVERWRITE ATTEMPT';
      const retryValid = validateBackupFile(JSON.stringify(buildScholarOSBackupPayload(newProfile)));
      await assert.rejects(
        () => restoreScholarOSBackup(retryValid, oldProfile),
        /nhật ký phục hồi|pending_restore/i
      );

      // Clean reboot replays legacy WAL -> restores OLD profile AND preserves existing chat + overlay PNGs!
      resetBootStateForTests();
      setActiveDriverForTests(driver);
      const reboot = await initializeStorageBoot();
      assert.equal(reboot.status, 'degraded');
      assert.equal((idb.stores.ScholarOSDB.get('primary') as typeof oldProfile).scratchpad, 'OLD SAFE PROFILE');
      assert.equal((JSON.parse(store.get(LS_KEY)!) as typeof oldProfile).scratchpad, 'OLD SAFE PROFILE');
      assert.deepEqual(idb.stores.chat_threads.get('threads'), existingChat);
      assert.deepEqual(idb.stores.overlay_threads.get('all'), existingOverlay);
    }
  );
});

test('R10 P0-R9-02 & P1-R9-01: Journal read/delete failure forces recovery read-only boot & Web Lock blocks concurrent tab race', async () => {
  const oldProfile = createSeedData();
  oldProfile.scratchpad = 'OLD DATA';

  // Case A: Journal read failure during boot -> status:'recovery' and canPersist() === false
  await withR10MockBrowser({}, async () => {
    const base = new MemoryStorageDriver();
    const failReadDriver: typeof base = Object.assign(Object.create(Object.getPrototypeOf(base)), base, {
      async get<T>(store: Parameters<typeof base.get>[0], key: string): Promise<T | null> {
        if (store === 'journal' && key === PENDING_RESTORE_JOURNAL_KEY) {
          throw new Error('Simulated IDB journal read corruption');
        }
        return base.get<T>(store, key);
      },
    });
    setActiveDriverForTests(failReadDriver);
    const res = await initializeStorageBoot();
    assert.equal(res.status, 'recovery');
    assert.equal(getBootState(), 'recovery');
    assert.equal(canPersist(), false);
  });

  // Case B: Journal deletion failure after replay -> status:'recovery' and canPersist() === false
  await withR10MockBrowser({ initialLegacy: oldProfile }, async ({ store }) => {
    const base = new MemoryStorageDriver();
    setActiveDriverForTests(base);
    await initializeStorageBoot();
    store.set(LS_KEY, JSON.stringify(oldProfile));
    const journal: PendingRestoreJournal = {
      status: 'in_progress',
      startedAt: '2026-12-14T21:00:00.000Z',
      expectedGeneration: 'G1',
      expectedRevision: 1,
      restoreScope: 'legacy_scholar_data',
      localStorageSnapshot: [[LS_KEY, JSON.stringify(oldProfile)]],
      storeSnapshots: {
        legacyIdb: { captured: true, present: true, value: oldProfile },
        chatThreads: { captured: false },
        overlay: { captured: false },
      },
    };
    await base.put('journal', PENDING_RESTORE_JOURNAL_KEY, journal);

    const failDeleteDriver: typeof base = Object.assign(Object.create(Object.getPrototypeOf(base)), base, {
      async delete(storeName: Parameters<typeof base.delete>[0], key: string): Promise<void> {
        if (storeName === 'journal' && key === PENDING_RESTORE_JOURNAL_KEY) {
          throw new Error('Simulated journal delete failure');
        }
        return base.delete(storeName, key);
      },
    });
    resetBootStateForTests();
    setActiveDriverForTests(failDeleteDriver);
    const res = await initializeStorageBoot();
    assert.equal(res.status, 'recovery');
    assert.equal(canPersist(), false);
  });

  // Case C: Concurrent Web Lock held by another tab blocks both secondary restore AND boot replay
  const navDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  let holderActive = true;
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      locks: {
        async request(
          _name: string,
          opts: { ifAvailable?: boolean; signal?: AbortSignal },
          cb: (lock: unknown) => Promise<unknown>
        ) {
          if (opts.ifAvailable && holderActive) {
            return cb(null);
          }
          if (opts.signal && holderActive) {
            opts.signal.dispatchEvent(new Event('abort'));
            const err = new Error('Lock request aborted while held by active tab');
            err.name = 'AbortError';
            throw err;
          }
          return cb({ name: _name });
        },
      },
    },
  });

  try {
    await withR10MockBrowser({ initialLegacy: oldProfile }, async () => {
      const driver = new MemoryStorageDriver();
      setActiveDriverForTests(driver);
      const lockedBoot = await initializeStorageBoot();
      assert.equal(lockedBoot.status, 'recovery');
      assert.match(lockedBoot.error || '', /ACTIVE_RESTORE_IN_ANOTHER_TAB/);

      holderActive = false;
      resetBootStateForTests();
      setActiveDriverForTests(driver);
      await initializeStorageBoot();

      holderActive = true;
      const v = validateBackupFile(JSON.stringify(buildScholarOSBackupPayload(oldProfile)));
      await assert.rejects(() => restoreScholarOSBackup(v, oldProfile), /tab ScholarOS khác/i);
    });
  } finally {
    if (navDesc) {
      Object.defineProperty(globalThis, 'navigator', navDesc);
    } else {
      delete (globalThis as Record<string, unknown>).navigator;
    }
  }
});

test('R10 P1-R9-02 & P1-R9-03: Strict PNG/MIME validation blocks malformed payloads & quick restore produces valid full export', async () => {
  const realPng = makeValidTestPngDataUrl(1500, 'r10-valid');
  const noteProfile = createSeedData();
  noteProfile.notes = [
    {
      id: 'n-r10',
      title: 'PNG Note',
      content: realPng,
      domain: 'it',
      tags: ['png'],
      pinned: false,
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:00:00.000Z',
      nextReviewDate: '2026-12-20',
    },
  ];
  const full = await buildFullScholarOSBackupPayloadAsync(noteProfile);
  assert.equal(validateBackupFile(JSON.stringify(full)).valid, true);

  // P1-R9-02 vector 1: Non-base64 image/png -> Reject
  const nonB64 = structuredClone(full);
  nonB64.mediaPayloads!.med_bkp_001.dataUrl = 'data:image/png,xyz';
  nonB64.mediaPayloads!.med_bkp_001.sha256 = computeBackupMediaSha256('data:image/png,xyz');
  assert.equal(validateBackupFile(JSON.stringify(nonB64)).valid, false);

  // P1-R9-02 vector 2: Non-media MIME text/plain;base64 -> Reject
  const textMime = structuredClone(full);
  const txtUrl = 'data:text/plain;base64,SGVsbG8=';
  textMime.mediaPayloads!.med_bkp_001.dataUrl = txtUrl;
  textMime.mediaPayloads!.med_bkp_001.mimeType = 'text/plain';
  textMime.mediaPayloads!.med_bkp_001.sizeBytes = 5;
  textMime.mediaPayloads!.med_bkp_001.sha256 = computeBackupMediaSha256(txtUrl);
  assert.equal(validateBackupFile(JSON.stringify(textMime)).valid, false);

  // P1-R9-02 vector 3: Valid base64 ("Hello") claiming image/png -> Reject!
  const fakePngBytes = structuredClone(full);
  const badPngUrl = 'data:image/png;base64,SGVsbG8=';
  fakePngBytes.mediaPayloads!.med_bkp_001.dataUrl = badPngUrl;
  fakePngBytes.mediaPayloads!.med_bkp_001.sizeBytes = 5;
  fakePngBytes.mediaPayloads!.med_bkp_001.sha256 = computeBackupMediaSha256(badPngUrl);
  assert.equal(validateBackupFile(JSON.stringify(fakePngBytes)).valid, false);

  // P1-R9-02 vector 4: Small inline poisoned PNG inside storage -> Reject!
  const inlineBad = buildScholarOSBackupPayload(createSeedData());
  (inlineBad.storage[LS_KEY] as typeof noteProfile).scratchpad = 'data:image/png;base64,SGVsbG8=';
  inlineBad.integrityChecksum = computeBackupStorageChecksum(inlineBad.storage);
  assert.equal(validateBackupFile(JSON.stringify(inlineBad)).valid, false);

  // P1-R9-03: Quick backup with heavy PNG (> 50 KB) -> restore on clean device -> full export -> self-validates cleanly!
  const heavyPng = makeValidTestPngDataUrl(60_000, 'r10-heavy-quick');
  const heavyProfile = createSeedData();
  heavyProfile.notes = [
    {
      id: 'n-heavy-quick',
      title: 'Heavy PNG',
      content: heavyPng,
      domain: 'it',
      tags: ['quick'],
      pinned: false,
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:00:00.000Z',
      nextReviewDate: '2026-12-20',
    },
  ];
  const quick = buildScholarOSBackupPayload(heavyProfile, { mode: 'quick' });
  assert.equal(quick.omittedMediaCount, 1);
  const quickValid = validateBackupFile(JSON.stringify(quick));
  assert.equal(quickValid.valid, true);

  await withR10MockBrowser({ initialOverlay: { t1: [{ id: 'o1', role: 'assistant', content: 'ok', createdAt: '2026-12-14T00:00:00.000Z', illustrationUrl: 'media-ref://legacy_dangling' }] } }, async () => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    // Restore quick backup onto clean device without heavyPng locally present
    const restored = await restoreScholarOSBackup(quickValid, createSeedData());
    assert.ok(!restored.restoredScholarData.notes[0].content.includes('media-ref://'));

    // Also store a pre-R10 stranded media-ref inside LS and export FULL -> must self-validate cleanly!
    const nextExport = await buildFullScholarOSBackupPayloadAsync(restored.restoredScholarData);
    assert.equal(nextExport.backupMode, 'full');
    assert.equal(nextExport.omittedMediaCount, 0);
    assert.equal(validateBackupFile(JSON.stringify(nextExport)).valid, true);
  });
});
