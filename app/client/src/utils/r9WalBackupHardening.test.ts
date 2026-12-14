import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import {
  getGenerationState,
  initializeStorageBoot,
  resetBootStateForTests,
  setActiveDriverForTests,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import { PENDING_RESTORE_JOURNAL_KEY, type PendingRestoreJournal } from '../storage/restoreJournal';
import {
  buildFullScholarOSBackupPayloadAsync,
  buildScholarOSBackupPayload,
  computeBackupMediaSha256,
  computeBackupStorageChecksum,
  restoreScholarOSBackup,
  validateBackupFile,
} from './backupStorage';
import { CHAT_THREADS_KEY, loadChatThreads } from './chatStorage';
import { LS_KEY } from './storage';
import { makeValidTestPngDataUrl } from './testPngFixture';

interface MockEnvCfg {
  failLegacyRead?: boolean;
  failLegacyWriteOnce?: boolean;
  failChatRead?: boolean;
  failOverlayRead?: boolean;
  failLsGetKeys?: Set<string>;
  failLsSetKeys?: Set<string>;
  failLsSetWhenKeyMatchesAfterFirst?: { key: string; blockValue: string };
  initialLegacy?: unknown;
  initialChat?: unknown;
  initialOverlay?: unknown;
}

function createFakeIdbEnv(cfg: MockEnvCfg) {
  const stores = {
    ScholarOSDB: new Map<string, unknown>(),
    chat_threads: new Map<string, unknown>(),
    overlay_threads: new Map<string, unknown>(),
  };
  if (cfg.initialLegacy !== undefined) stores.ScholarOSDB.set('primary', structuredClone(cfg.initialLegacy));
  if (cfg.initialChat !== undefined) stores.chat_threads.set('threads', structuredClone(cfg.initialChat));
  if (cfg.initialOverlay !== undefined) stores.overlay_threads.set('all', structuredClone(cfg.initialOverlay));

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
                        if (dbName === 'ScholarOSDB' && cfg.failLegacyRead) {
                          getReq.error = new Error('Simulated ScholarOSDB read error');
                          (getReq.onerror as (() => void) | null)?.();
                          return;
                        }
                        if (dbName === 'scholaros_chat_history_db' && storeName === 'chat_threads' && cfg.failChatRead) {
                          getReq.error = new Error('Simulated chat_threads read error');
                          (getReq.onerror as (() => void) | null)?.();
                          return;
                        }
                        if (dbName === 'scholaros_chat_history_db' && storeName === 'overlay_threads' && cfg.failOverlayRead) {
                          getReq.error = new Error('Simulated overlay_threads read error');
                          (getReq.onerror as (() => void) | null)?.();
                          return;
                        }
                        getReq.result = bucket.has(key) ? structuredClone(bucket.get(key)) : undefined;
                        (getReq.onsuccess as (() => void) | null)?.();
                      });
                      return getReq;
                    },
                    put(val: unknown, key: string) {
                      queueMicrotask(() => {
                        if (dbName === 'ScholarOSDB' && cfg.failLegacyWriteOnce && failLegacyWriteCount === 1) {
                          failLegacyWriteCount += 1;
                          tx.error = new Error('Simulated rollback write failure on ScholarOSDB');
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

async function withMockBrowser<T>(
  cfg: MockEnvCfg,
  fn: (env: { store: Map<string, string>; idb: ReturnType<typeof createFakeIdbEnv> }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const idb = createFakeIdbEnv(cfg);
  const g = globalThis as Record<string, unknown>;
  const prevWindow = g.window;
  g.window = {
    localStorage: {
      getItem: (k: string) => {
        if (cfg.failLsGetKeys?.has(k)) {
          throw new Error(`Simulated localStorage read error for ${k}`);
        }
        return store.has(k) ? store.get(k)! : null;
      },
      setItem: (k: string, v: string) => {
        if (cfg.failLsSetKeys?.has(k)) {
          throw new Error(`QuotaExceededError on ${k}`);
        }
        if (
          cfg.failLsSetWhenKeyMatchesAfterFirst &&
          k === cfg.failLsSetWhenKeyMatchesAfterFirst.key &&
          v === cfg.failLsSetWhenKeyMatchesAfterFirst.blockValue
        ) {
          throw new Error(`Simulated rollback LS failure on ${k}`);
        }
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

test('R9 P0-01A/B: Failed rollback & interrupted restore recover cleanly via WAL journal on reboot (never resurrect NEW)', async () => {
  const oldProfile = createSeedData();
  oldProfile.scratchpad = 'OLD SAFE';
  oldProfile.updatedAt = '2026-12-01T00:00:00.000Z';

  const newProfile = createSeedData();
  newProfile.scratchpad = 'NEW ABORTED';
  newProfile.updatedAt = '2026-12-14T20:00:00.000Z';

  const backup = buildScholarOSBackupPayload(newProfile);
  const validation = validateBackupFile(JSON.stringify(backup));
  assert.equal(validation.valid, true);

  // Case A: Generation switch fails AND legacy ScholarOSDB rollback write fails ->
  // WAL journal remains intact, and reboot (initializeStorageBoot) restores OLD in ScholarOSDB!
  await withMockBrowser({ initialLegacy: oldProfile, failLegacyWriteOnce: true }, async ({ store, idb }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();
    store.set(LS_KEY, JSON.stringify(oldProfile));

    driver.failNextAtomicSwitch = true;
    await assert.rejects(() => restoreScholarOSBackup(validation, oldProfile), /hoàn tác gặp lỗi/i);
    // WAL journal preserved for boot recovery; ScholarOSDB still temporarily holds NEW
    assert.ok(await driver.get('journal', PENDING_RESTORE_JOURNAL_KEY));
    assert.equal((idb.stores.ScholarOSDB.get('primary') as typeof oldProfile).scratchpad, 'NEW ABORTED');

    // Simulate page reload while keeping the same driver + IDB stores:
    resetBootStateForTests();
    setActiveDriverForTests(driver);
    const reboot = await initializeStorageBoot();
    assert.equal(reboot.status, 'degraded');
    assert.equal((idb.stores.ScholarOSDB.get('primary') as typeof oldProfile).scratchpad, 'OLD SAFE');
    assert.equal((JSON.parse(store.get(LS_KEY)!) as typeof oldProfile).scratchpad, 'OLD SAFE');
    assert.equal(await driver.get('journal', PENDING_RESTORE_JOURNAL_KEY), null);
  });

  // Case B: Interrupted restore right before switchGenerationAtomic (G1 active, NEW written to LS & IDB)
  await withMockBrowser({ initialLegacy: newProfile }, async ({ store, idb }) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();
    const g1 = getGenerationState();
    store.set(LS_KEY, JSON.stringify(newProfile));

    const interruptedJournal: PendingRestoreJournal = {
      status: 'in_progress',
      startedAt: '2026-12-14T20:00:01.000Z',
      expectedGeneration: g1.activeGeneration,
      expectedRevision: g1.activeRevision,
      localStorageSnapshot: [[LS_KEY, JSON.stringify(oldProfile)]],
      legacyIdbSnapshot: oldProfile,
      chatThreadsSnapshot: null,
      overlaySnapshot: null,
    };
    await driver.put('journal', PENDING_RESTORE_JOURNAL_KEY, interruptedJournal);

    resetBootStateForTests();
    setActiveDriverForTests(driver);
    const reboot = await initializeStorageBoot();
    assert.equal(reboot.status, 'degraded');
    assert.equal((idb.stores.ScholarOSDB.get('primary') as typeof oldProfile).scratchpad, 'OLD SAFE');
    assert.equal((JSON.parse(store.get(LS_KEY)!) as typeof oldProfile).scratchpad, 'OLD SAFE');
  });
});

test('R9 P0-01C/D: Strict LS errors/rollback verification and arithmetic thread title preservation', async () => {
  const oldProfile = createSeedData();
  oldProfile.scratchpad = 'OLD LS';
  const oldSubjects = JSON.stringify([{ id: 'old-s', name: 'Old Subj' }]);

  const newProfile = createSeedData();
  newProfile.scratchpad = 'NEW LS';
  const backup = buildScholarOSBackupPayload(newProfile);
  backup.storage['scholaros_subjects_v1'] = [{ id: 'new-s', name: 'New Subj' }];
  backup.integrityChecksum = computeBackupStorageChecksum(backup.storage);
  const validation = validateBackupFile(JSON.stringify(backup));

  // Rejecting main LS_KEY write even when IDB succeeds must reject & roll back!
  await withMockBrowser(
    { initialLegacy: oldProfile, failLsSetKeys: new Set([LS_KEY]) },
    async ({ store }) => {
      const driver = new MemoryStorageDriver();
      setActiveDriverForTests(driver);
      await initializeStorageBoot();
      store.set(LS_KEY, JSON.stringify(oldProfile));

      await assert.rejects(() => restoreScholarOSBackup(validation, oldProfile), /hoàn tác/i);
      assert.equal((JSON.parse(store.get(LS_KEY)!) as typeof oldProfile).scratchpad, 'OLD LS');
    }
  );

  // Failing LS snapshot read aborts BEFORE any writes and preserves old subject
  await withMockBrowser(
    { initialLegacy: oldProfile, failLsGetKeys: new Set(['scholaros_subjects_v1']) },
    async ({ store }) => {
      const driver = new MemoryStorageDriver();
      setActiveDriverForTests(driver);
      await initializeStorageBoot();
      store.set(LS_KEY, JSON.stringify(oldProfile));

      await assert.rejects(() => restoreScholarOSBackup(validation, oldProfile), /read error/i);
      assert.equal((JSON.parse(store.get(LS_KEY)!) as typeof oldProfile).scratchpad, 'OLD LS');
    }
  );

  // Failing auxiliary LS rollback reports warning and preserves WAL journal
  await withMockBrowser(
    {
      initialLegacy: oldProfile,
      failLsSetWhenKeyMatchesAfterFirst: {
        key: 'scholaros_subjects_v1',
        blockValue: oldSubjects,
      },
    },
    async ({ store }) => {
      const driver = new MemoryStorageDriver();
      setActiveDriverForTests(driver);
      await initializeStorageBoot();
      store.set(LS_KEY, JSON.stringify(oldProfile));
      store.set('scholaros_subjects_v1', oldSubjects);
      driver.failNextAtomicSwitch = true;

      await assert.rejects(
        () => restoreScholarOSBackup(validation, oldProfile),
        /localStorage:scholaros_subjects_v1/i
      );
      assert.ok(await driver.get('journal', PENDING_RESTORE_JOURNAL_KEY));
    }
  );

  // P0-01D: Arithmetic/binary chat thread title is NEVER filtered out
  await withMockBrowser({}, async ({ store }) => {
    store.set(
      CHAT_THREADS_KEY,
      JSON.stringify([
        {
          id: 'thr_bin',
          title: 'Why 1+1=10 in binary',
          domain: 'it',
          createdAt: '2026-12-14T00:00:00.000Z',
          updatedAt: '2026-12-14T00:00:00.000Z',
          messages: [
            {
              id: 'm1',
              role: 'user',
              content: 'Explain why 1+1=10',
              timestamp: '10:00',
            },
          ],
        },
      ])
    );
    const loaded = loadChatThreads();
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].title, 'Why 1+1=10 in binary');
  });
});

test('R9 P0-02 & P1-11: Full export throws on IDB read errors; validation blocks plain text/bad base64/empty/dangling media-refs', async () => {
  await withMockBrowser({ failChatRead: true }, async () => {
    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /IndexedDB/i
    );
  });

  await withMockBrowser({ failOverlayRead: true }, async () => {
    await assert.rejects(
      () => buildFullScholarOSBackupPayloadAsync(createSeedData()),
      /IndexedDB/i
    );
  });

  const samplePng = makeValidTestPngDataUrl(1500, 'r9-media');
  const profile = createSeedData();
  profile.notes = [
    {
      id: 'n-media',
      title: 'Note',
      content: samplePng,
      domain: 'it',
      tags: ['test'],
      pinned: false,
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:00:00.000Z',
      nextReviewDate: '2026-12-20',
    },
  ];
  const full = await buildFullScholarOSBackupPayloadAsync(profile);

  // 1) Plain text dataUrl with matching SHA-256 -> FAIL
  const plainTextPayload = structuredClone(full);
  plainTextPayload.mediaPayloads!.med_bkp_001.dataUrl = 'just plain text, not a data URL';
  plainTextPayload.mediaPayloads!.med_bkp_001.sha256 = computeBackupMediaSha256('just plain text, not a data URL');
  assert.equal(validateBackupFile(JSON.stringify(plainTextPayload)).valid, false);

  // 2) Invalid Base64 dataUrl with matching SHA-256 -> FAIL
  const badBase64Payload = structuredClone(full);
  const badUrl = 'data:image/png;base64,not*valid!';
  badBase64Payload.mediaPayloads!.med_bkp_001.dataUrl = badUrl;
  badBase64Payload.mediaPayloads!.med_bkp_001.sha256 = computeBackupMediaSha256(badUrl);
  assert.equal(validateBackupFile(JSON.stringify(badBase64Payload)).valid, false);

  // 3) Empty media-ref:// -> FAIL
  const emptyRef = structuredClone(full);
  (emptyRef.storage[LS_KEY] as typeof profile).notes[0].content = 'media-ref://';
  emptyRef.integrityChecksum = computeBackupStorageChecksum(emptyRef.storage);
  assert.equal(validateBackupFile(JSON.stringify(emptyRef)).valid, false);

  // 4) Stripped backupMode + mediaPayloads with dangling media-ref:// -> FAIL
  const stripped = structuredClone(full) as unknown as Record<string, unknown>;
  delete stripped.backupMode;
  delete stripped.mediaPayloads;
  assert.equal(validateBackupFile(JSON.stringify(stripped)).valid, false);

  // 5) Relabeled full -> quick without mediaPayloads & omitted=false -> FAIL
  const relabeled = structuredClone(full);
  relabeled.backupMode = 'quick';
  delete relabeled.mediaPayloads;
  assert.equal(validateBackupFile(JSON.stringify(relabeled)).valid, false);
});
