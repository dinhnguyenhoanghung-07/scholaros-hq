import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import {
  JUDGE_SUITE_HASHES,
  JUDGE_SUITE_TEST_COUNTS,
} from '../data/judgeSuiteHashes.generated';
import { TOEIC_MINI_TEST_CATALOG } from '../data/toeicPhaB1TestsData';
import {
  getGenerationState,
  initializeStorageBoot,
  resetBootStateForTests,
  setActiveDriverForTests,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  buildFullScholarOSBackupPayloadAsync,
  buildScholarOSBackupPayload,
  computeBackupStorageChecksum,
  restoreScholarOSBackup,
  validateBackupFile,
} from './backupStorage';
import { CHAT_THREADS_KEY } from './chatStorage';
import { makeValidTestPngDataUrl } from './testPngFixture';
import {
  computeHolisticHonestMastery,
  computeHolisticLessonLevel,
  countDistinctHolisticChallengeDays,
  DEVELOPMENT_PROGRESS_STORAGE_KEY,
} from './developmentProgressStorage';
import { isStrictVerifiedCompilerAc } from './judgeVerification';
import { LS_KEY } from './storage';
import { buildIibcExamAudioScript } from './toeicAudioSource';
import { TUTOR_OVERLAY_STORAGE_KEY } from './tutorOverlayStore';
import { handleAiCompletionRoute } from '../../../worker-proxy/src/routes/ai';

interface MockIDBConfig {
  failLegacyRead?: boolean;
  failChatWrite?: boolean;
  abortOverlayWrite?: boolean;
  initialLegacy?: unknown;
  initialChat?: unknown;
  initialOverlay?: unknown;
}

function createFakeIndexedDB(cfg: MockIDBConfig) {
  const stores = {
    ScholarOSDB: { snapshots: new Map<string, unknown>() },
    ScholarOSChatHistoryDB: {
      tutorOverlay: new Map<string, unknown>(),
      chatThreads: new Map<string, unknown>(),
    },
  };
  if (cfg.initialLegacy !== undefined) {
    stores.ScholarOSDB.snapshots.set('primary', structuredClone(cfg.initialLegacy));
  }
  if (cfg.initialChat !== undefined) {
    stores.ScholarOSChatHistoryDB.chatThreads.set('threads', structuredClone(cfg.initialChat));
  }
  if (cfg.initialOverlay !== undefined) {
    stores.ScholarOSChatHistoryDB.tutorOverlay.set('map', structuredClone(cfg.initialOverlay));
  }

  const makeReq = () => {
    const req: Record<string, unknown> = {
      result: undefined,
      error: null,
      onsuccess: null,
      onerror: null,
      onupgradeneeded: null,
    };
    return req;
  };

  return {
    stores,
    indexedDB: {
      open(dbName: string) {
        const req = makeReq();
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
                  ? stores.ScholarOSDB.snapshots
                  : storeName === 'chat_threads'
                    ? stores.ScholarOSChatHistoryDB.chatThreads
                    : stores.ScholarOSChatHistoryDB.tutorOverlay;

              return {
                ...tx,
                objectStore() {
                  return {
                    get(key: string) {
                      const getReq = makeReq();
                      queueMicrotask(() => {
                        if (dbName === 'ScholarOSDB' && cfg.failLegacyRead) {
                          getReq.error = new Error('Simulated IDB read failure');
                          (getReq.onerror as (() => void) | null)?.();
                          return;
                        }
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
                          dbName === 'scholaros_chat_history_db' &&
                          storeName === 'chat_threads' &&
                          cfg.failChatWrite
                        ) {
                          tx.error = new Error('Simulated chat IDB write error');
                          (tx.onerror as (() => void) | null)?.();
                          return;
                        }
                        if (
                          dbName === 'scholaros_chat_history_db' &&
                          storeName === 'overlay_threads' &&
                          cfg.abortOverlayWrite
                        ) {
                          tx.error = new Error('Simulated overlay IDB tx abort');
                          (tx.onabort as (() => void) | null)?.();
                          return;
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

async function withMockBrowserWindowAndIdb<T>(
  cfg: MockIDBConfig,
  fn: (env: { store: Map<string, string>; idb: ReturnType<typeof createFakeIndexedDB> }) => Promise<T>
): Promise<T> {
  const store = new Map<string, string>();
  const idb = createFakeIndexedDB(cfg);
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

test('R8 P0-01: Failed/aborted IDB writes or read errors propagate and roll back all stores cleanly', async () => {
  const oldProfile = createSeedData();
  oldProfile.scratchpad = 'Keep original scratchpad';
  oldProfile.updatedAt = '2026-12-01T00:00:00.000Z';

  const incoming = createSeedData();
  incoming.scratchpad = 'Aborted new scratchpad';
  incoming.updatedAt = '2026-12-14T15:00:00.000Z';

  // Build valid full backup containing chatThreads & overlay
  const backup = buildScholarOSBackupPayload(incoming);
  backup.storage[CHAT_THREADS_KEY] = [
    {
      id: 'thr_new',
      title: 'Thread New',
      domain: 'it',
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:00:00.000Z',
      messages: [],
    },
  ];
  backup.integrityChecksum = computeBackupStorageChecksum(backup.storage);
  const validation = validateBackupFile(JSON.stringify(backup));
  assert.equal(validation.valid, true);

  // Case 1: Chat IDB write failure must throw AND roll back LS + ScholarOSDB AND leave ScholarOSCore generation untouched
  await withMockBrowserWindowAndIdb(
    { failChatWrite: true, initialLegacy: oldProfile },
    async ({ store, idb }) => {
      const driver = new MemoryStorageDriver();
      setActiveDriverForTests(driver);
      await initializeStorageBoot();
      const beforeGen = getGenerationState();
      store.set(LS_KEY, JSON.stringify(oldProfile));

      await assert.rejects(() => restoreScholarOSBackup(validation, oldProfile), /IndexedDB|hoàn tác/i);
      assert.deepEqual(getGenerationState(), beforeGen);
      assert.equal((JSON.parse(store.get(LS_KEY)!) as typeof oldProfile).scratchpad, 'Keep original scratchpad');
      assert.equal(
        (idb.stores.ScholarOSDB.snapshots.get('primary') as typeof oldProfile).scratchpad,
        'Keep original scratchpad'
      );
    }
  );

  // Case 2: Overlay IDB tx abort must also abort before ScholarOSCore commit and roll back cleanly
  const backupWithOverlay = buildScholarOSBackupPayload(incoming);
  backupWithOverlay.storage[TUTOR_OVERLAY_STORAGE_KEY] = { thr_1: [] };
  backupWithOverlay.integrityChecksum = computeBackupStorageChecksum(backupWithOverlay.storage);
  const validationOverlay = validateBackupFile(JSON.stringify(backupWithOverlay));
  assert.equal(validationOverlay.valid, true);

  await withMockBrowserWindowAndIdb(
    { abortOverlayWrite: true, initialLegacy: oldProfile },
    async ({ store }) => {
      const driver = new MemoryStorageDriver();
      setActiveDriverForTests(driver);
      await initializeStorageBoot();
      const beforeGen = getGenerationState();
      store.set(LS_KEY, JSON.stringify(oldProfile));

      await assert.rejects(() => restoreScholarOSBackup(validationOverlay, oldProfile), /IndexedDB|hoàn tác/i);
      assert.deepEqual(getGenerationState(), beforeGen);
    }
  );

  // Case 3: Failed legacy IDB snapshot read aborts before deleting existing ScholarOSDB record
  await withMockBrowserWindowAndIdb(
    { failLegacyRead: true, initialLegacy: oldProfile },
    async ({ idb }) => {
      const driver = new MemoryStorageDriver();
      setActiveDriverForTests(driver);
      await initializeStorageBoot();

      await assert.rejects(() => restoreScholarOSBackup(validation, oldProfile), /sao chụp|IndexedDB/i);
      assert.equal(
        (idb.stores.ScholarOSDB.snapshots.get('primary') as typeof oldProfile).scratchpad,
        'Keep original scratchpad'
      );
    }
  );
});

test('R8 P1-11: Rejects string schemaVersion "3" bypass and full backups with missing mediaPayloads', async () => {
  const samplePng = makeValidTestPngDataUrl(1500, 'r8-media');
  const profile = createSeedData();
  profile.notes = [
    {
      id: 'n-r8',
      title: 'Media note',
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

  // String "3" with missing integrityChecksum must FAIL
  const stringSchema = structuredClone(full) as unknown as Record<string, unknown>;
  stringSchema.schemaVersion = '3';
  delete stringSchema.integrityChecksum;
  assert.equal(validateBackupFile(JSON.stringify(stringSchema)).valid, false);

  // Deleting a referenced mediaPayload must FAIL
  const missingMedia = structuredClone(full);
  delete missingMedia.mediaPayloads!.med_bkp_001;
  const missingRes = validateBackupFile(JSON.stringify(missingMedia));
  assert.equal(missingRes.valid, false);
  assert.match(missingRes.error || '', /med_bkp_001/i);
});

test('R8 P1-10: Fragmented 5-byte SSE chunks and split multi-byte UTF-8 Vietnamese characters never stall', async () => {
  const sseFull = [
    'data: {"candidates":[{"content":{"parts":[{"text":"Giải thích "}]}]}\n\n',
    'data: {"candidates":[{"content":{"parts":[{"text":"nghiệm phương trình bậc hai."}]}}]}\n\n',
    'data: [DONE]\n\n',
  ].join('');
  // Wait: ensure valid JSON above
  const validSse = [
    'data: {"candidates":[{"content":{"parts":[{"text":"Giải thích "}]}}]}\n\n',
    'data: {"candidates":[{"content":{"parts":[{"text":"nghiệm phương trình bậc hai."}]}}]}\n\n',
    'data: [DONE]\n\n',
  ].join('');
  const bytes = new TextEncoder().encode(validSse);

  const chunkedStream = new ReadableStream<Uint8Array>({
    start(controller) {
      // Split across arbitrary 5-byte chunks (cuts right through UTF-8 accents & JSON frames!)
      for (let i = 0; i < bytes.length; i += 5) {
        controller.enqueue(bytes.slice(i, i + 5));
      }
      controller.close();
    },
  });

  const res = await handleAiCompletionRoute(
    new Request('https://worker.example/api/ai/chat-stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hi', model: 'gemini-2.5-flash' }),
    }),
    new URL('https://worker.example/api/ai/chat-stream'),
    {},
    'fake-key',
    (async () =>
      new Response(chunkedStream, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      })) as typeof fetch
  );

  const ndjson = await res.text();
  const events = ndjson
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l) as { type: string; delta?: string; reply?: string });
  const doneEvent = events.find((e) => e.type === 'done');
  assert.ok(doneEvent);
  assert.equal(doneEvent.reply, 'Giải thích nghiệm phương trình bậc hai.');
  void sseFull;
});

test('R8 P1-01, P1-03 & P1-04: English Part 1 IIBC audio, strict dated Holistic days, and suite test-count binding', () => {
  // P1-01: All 9 Part 1 questions in catalog must carry 4 English audioOptionsEn (36/36 ASCII statements)
  const part1Questions = TOEIC_MINI_TEST_CATALOG.flatMap((t) =>
    t.questions.filter((q) => q.part === 1)
  );
  assert.equal(part1Questions.length, 9);
  for (const q of part1Questions) {
    assert.ok(Array.isArray(q.audioOptionsEn) && q.audioOptionsEn.length === 4, `${q.id} missing audioOptionsEn`);
    const script = buildIibcExamAudioScript({
      part: 1,
      prompt: q.prompt,
      options: q.options,
      audioOptionsEn: q.audioOptionsEn,
      script: q.audioText,
    });
    assert.match(script, /A\.\s+.*\s+B\.\s+.*\s+C\.\s+.*\s+D\.\s+/);
    // Must contain only ASCII/Latin English letters (no Vietnamese diacritics)
    assert.equal(/[^\x20-\x7E\u2018\u2019]/.test(script), false, `Non-English char in Part 1 script: ${script}`);
  }

  // P1-03: Undated legacy holistic challenge must yield 0 distinct days and cannot unlock practiced/applied
  assert.equal(
    countDistinctHolisticChallengeDays({
      startedDate: '2026-12-01',
      completedDayIds: ['d1', 'd2', 'd3', 'd4', 'd5'],
    }),
    0
  );
  const legacyUndatedEntry = {
    contentVersion: '1.0',
    quizBestScore: 5,
    quizTotal: 5,
    challenge: {
      startedDate: '2026-12-01',
      completedDayIds: ['d1', 'd2', 'd3', 'd4', 'd5'],
      completedDateByDayId: {},
    },
    transferCheck: {
      dueDate: '2026-12-08',
      attempts: 1,
      correctCount: 5,
      totalCount: 5,
      passedAt: '2026-12-09T12:00:00Z',
    },
  };
  assert.equal(
    computeHolisticHonestMastery([true, true, true, true], legacyUndatedEntry, '2026-12-10').state,
    'quiz_passed'
  );
  assert.equal(
    computeHolisticLessonLevel([true, true, true, true], legacyUndatedEntry, '2026-12-10'),
    'learned'
  );
  void DEVELOPMENT_PROGRESS_STORAGE_KEY;

  // P1-04: Spoofed 1/1 with matching suite hash is rejected by expectedCountMap
  const multiTestProblemId = Object.keys(JUDGE_SUITE_TEST_COUNTS).find(
    (id) => JUDGE_SUITE_TEST_COUNTS[id] >= 3
  )!;
  assert.ok(multiTestProblemId);
  assert.equal(
    isStrictVerifiedCompilerAc({
      problemId: multiTestProblemId,
      expectedHashMap: JUDGE_SUITE_HASHES,
      expectedCountMap: JUDGE_SUITE_TEST_COUNTS,
      result: {
        language: 'cpp',
        compiled: true,
        status: 'AC',
        timeMs: 5,
        passed: 1,
        total: 1,
        verified: true,
        verifiedSuiteHash: JUDGE_SUITE_HASHES[multiTestProblemId],
        engine: 'local-g++',
      },
    }),
    false
  );
});
