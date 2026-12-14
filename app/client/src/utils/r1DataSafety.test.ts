import assert from 'node:assert/strict';
import test from 'node:test';

import { createSeedData } from '../data/seedData';
import {
  canPersist,
  initializeStorageBoot,
  commitGenerationSnapshot,
  resetBootStateForTests,
  setActiveDriverForTests,
  setRestoreInProgress,
} from '../storage/bootstrap';
import { MemoryStorageDriver } from '../storage/drivers';
import {
  hasAnyMeaningfulScholarData,
  sanitizeProgressV3State,
  sanitizeScholarData,
} from '../storage/sanitize';
import {
  BACKUP_STORAGE_KEYS,
  buildFullScholarOSBackupPayloadAsync,
  buildScholarOSBackupPayload,
  computeBackupStorageChecksum,
  resolveMediaRefUrl,
  restoreScholarOSBackup,
  validateBackupFile,
} from './backupStorage';
import { loadExams } from './plannerToolsStorage';
import { createDefaultProgressV3State } from './progressV3Storage';
import { LS_KEY } from './storage';
import { makeValidTestPngDataUrl } from './testPngFixture';

interface MockWindowOptions {
  failSetItemKeys?: Set<string>;
}

async function withMockBrowserWindow(
  fn: (store: Map<string, string>) => Promise<void> | void,
  options?: MockWindowOptions
): Promise<void> {
  const store = new Map<string, string>();
  const g = globalThis as Record<string, unknown>;
  const prevWindow = g.window;

  const fakeWindow = {
    localStorage: {
      get length() {
        return store.size;
      },
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        if (options?.failSetItemKeys?.has(k)) {
          throw new Error('QuotaExceededError: simulated storage full');
        }
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
    },
    dispatchEvent: () => true,
  };

  g.window = fakeWindow;
  resetBootStateForTests();
  try {
    await fn(store);
  } finally {
    resetBootStateForTests();
    if (prevWindow === undefined) {
      delete g.window;
    } else {
      g.window = prevWindow;
    }
  }
}

test('P0-01: loadExams preserves custom exams and empty [] without migration overwrite, and hasAnyMeaningfulScholarData detects legacy profiles', async () => {
  await withMockBrowserWindow((store) => {
    const customExams = [
      {
        id: 'custom-exam-1',
        courseCode: 'INT2204',
        title: 'Lập trình hướng đối tượng',
        date: '2026-12-28',
        time: '09:00',
        room: 'A1-202',
        format: 'Viết + Thực hành',
        targetScore: '9.0',
        readiness: 65,
        isFinalExam: true,
        domain: 'it',
      },
    ];
    store.set('scholaros_exams_v1', JSON.stringify(customExams));
    // Intentionally leave migration key unset
    const loadedCustom = loadExams();
    assert.equal(loadedCustom.length, 1);
    assert.equal(loadedCustom[0].id, 'custom-exam-1');

    // Intentional empty list [] must NOT be overwritten by default final-5 seed
    store.delete('scholaros_exams_final5_migrated_v1');
    store.set('scholaros_exams_v1', JSON.stringify([]));
    const loadedEmpty = loadExams();
    assert.deepEqual(loadedEmpty, []);
  });

  const emptyProfile = createSeedData();
  assert.equal(hasAnyMeaningfulScholarData(emptyProfile), false);

  const tasksOnlyProfile = {
    ...createSeedData(),
    tasks: [
      {
        id: 't-1',
        title: 'Ôn STL vector',
        status: 'todo' as const,
        priority: 'high' as const,
        domain: 'it' as const,
        createdAt: '2026-12-10T00:00:00.000Z',
      },
    ],
  };
  assert.equal(hasAnyMeaningfulScholarData(tasksOnlyProfile), true);

  const scratchpadOnlyProfile = {
    ...createSeedData(),
    scratchpad: 'Ghi chú nháp quan trọng của anh',
  };
  assert.equal(hasAnyMeaningfulScholarData(scratchpadOnlyProfile), true);
});

test('P0-02: restoreScholarOSBackup rolls back all keys on QuotaExceededError and verifies read-back on happy path', async () => {
  const currentData = createSeedData();
  currentData.updatedAt = '2026-12-01T00:00:00.000Z';
  currentData.settings.geminiApiKey = 'secret-device-key-must-stay';

  const incomingProfile = createSeedData();
  incomingProfile.notes = [
    {
      id: 'n-restored-1',
      title: 'Ghi chú khôi phục',
      content: 'Nội dung học tập đã sao lưu',
      domain: 'it',
      tags: ['cpp'],
      pinned: false,
      createdAt: '2026-12-10T00:00:00.000Z',
      updatedAt: '2026-12-10T00:00:00.000Z',
      nextReviewDate: '2026-12-20',
    },
  ];

  // Quota fail scenario on LS_KEY
  await withMockBrowserWindow(
    async (store) => {
      const driver = new MemoryStorageDriver();
      setActiveDriverForTests(driver);
      await initializeStorageBoot();

      const oldSubjects = JSON.stringify([{ id: 'old-subj', name: 'Old Subject' }]);
      const oldMain = JSON.stringify({ ...currentData, updatedAt: '2026-12-01T00:00:00.000Z' });
      store.set(LS_KEY, oldMain);
      store.set('scholaros_subjects_v1', oldSubjects);

      const backupPayload = buildScholarOSBackupPayload(incomingProfile);
      backupPayload.storage['scholaros_subjects_v1'] = [{ id: 'new-subj', name: 'New Subject' }];
      backupPayload.integrityChecksum = computeBackupStorageChecksum(backupPayload.storage);
      const validation = validateBackupFile(JSON.stringify(backupPayload));
      assert.equal(validation.valid, true);

      await assert.rejects(
        () => restoreScholarOSBackup(validation, currentData),
        /Bộ nhớ trình duyệt bị đầy|QuotaExceededError|hoàn tác/i
      );

      // Must roll back BOTH LS_KEY and secondary keys identically
      assert.equal(store.get(LS_KEY), oldMain);
      assert.equal(store.get('scholaros_subjects_v1'), oldSubjects);
    },
    { failSetItemKeys: new Set([LS_KEY]) }
  );

  // Happy path scenario (including TOEIC draft key preservation in BACKUP_STORAGE_KEYS)
  assert.ok(BACKUP_STORAGE_KEYS.includes('scholaros_toeic_test_draft_toeic-mt-b1-01_v3'));
  await withMockBrowserWindow(async (store) => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const backupPayload = buildScholarOSBackupPayload(incomingProfile);
    backupPayload.storage['scholaros_toeic_test_draft_toeic-mt-b1-01_v3'] = {
      answers: { q1: 'B' },
    };
    backupPayload.integrityChecksum = computeBackupStorageChecksum(backupPayload.storage);
    const validation = validateBackupFile(JSON.stringify(backupPayload));
    assert.equal(validation.valid, true);

    const res = await restoreScholarOSBackup(validation, currentData);
    assert.equal(res.restoredScholarData.notes.length, 1);
    assert.equal(res.restoredScholarData.settings.geminiApiKey, 'secret-device-key-must-stay');

    const storedMain = JSON.parse(store.get(LS_KEY) || '{}') as { updatedAt?: string };
    assert.equal(storedMain.updatedAt, res.restoredScholarData.updatedAt);
    assert.equal(
      store.get('scholaros_toeic_test_draft_toeic-mt-b1-01_v3'),
      JSON.stringify({ answers: { q1: 'B' } })
    );
  });
});

test('P0-03: quick mode reports omitted media truthfully while full mode embeds SHA-256 media, rejects tampering & rehydrates', async () => {
  const heavyDataUrl = makeValidTestPngDataUrl(60_000, 'r1-heavy');
  const profile = createSeedData();
  profile.notes = [
    {
      id: 'n-media-1',
      title: 'Hình minh họa 3D',
      content: heavyDataUrl,
      domain: 'it',
      tags: ['3d'],
      pinned: false,
      createdAt: '2026-12-10T00:00:00.000Z',
      updatedAt: '2026-12-10T00:00:00.000Z',
      nextReviewDate: '2026-12-20',
    },
  ];

  const quick = buildScholarOSBackupPayload(profile, { mode: 'quick' });
  assert.equal(quick.backupMode, 'quick');
  assert.equal(quick.omittedMediaCount, 1);
  assert.equal(quick.mediaPayloads, undefined);
  const quickNote = (quick.storage[LS_KEY] as typeof profile).notes[0];
  assert.equal(quickNote.content, 'media-ref://med_bkp_001');
  assert.equal(resolveMediaRefUrl(quickNote.content), null);

  const full = await buildFullScholarOSBackupPayloadAsync(profile);
  assert.equal(full.backupMode, 'full');
  assert.equal(full.omittedMediaCount, 0);
  assert.ok(full.mediaPayloads?.med_bkp_001);
  assert.equal(full.mediaPayloads?.med_bkp_001.sha256.length, 64);
  assert.equal(
    resolveMediaRefUrl('media-ref://med_bkp_001', full.mediaPayloads),
    heavyDataUrl
  );

  const validFull = validateBackupFile(JSON.stringify(full));
  assert.equal(validFull.valid, true);
  assert.equal(validFull.hasEmbeddedMedia, true);

  // Tamper checksum/payload -> validation must fail
  const tampered = structuredClone(full);
  tampered.mediaPayloads!.med_bkp_001.dataUrl = makeValidTestPngDataUrl(60_000, 'r1-tampered');
  const tamperedRes = validateBackupFile(JSON.stringify(tampered));
  assert.equal(tamperedRes.valid, false);
  assert.match(tamperedRes.error || '', /checksum/i);

  // Restoring valid full backup rehydrates exact original bytes
  await withMockBrowserWindow(async () => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    await initializeStorageBoot();

    const restored = await restoreScholarOSBackup(validFull, createSeedData());
    assert.equal(restored.restoredScholarData.notes[0].content, heavyDataUrl);
  });
});

test('P0-04: domain and ProgressV3 sanitizers drop null/corrupt entries and record quarantine records cleanly', () => {
  const seed = createSeedData();
  const sanitized = sanitizeScholarData(
    {
      notes: [null, 'corrupt-string', { id: 'n-valid', title: 'OK' }],
      cards: [null, { id: 'c-valid', front: 'Q', back: 'A' }],
      tasks: [undefined, 42, { id: 't-valid', title: 'Task 1' }],
    },
    seed
  );

  assert.equal(sanitized.changed, true);
  assert.equal(sanitized.data.notes.length, 1);
  assert.equal(sanitized.data.notes[0].id, 'n-valid');
  assert.match(sanitized.data.notes[0].nextReviewDate || '', /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(sanitized.data.cards.length, 1);
  assert.equal(sanitized.data.tasks.length, 1);
  assert.ok(sanitized.quarantined.length >= 5);

  const validMistake = {
    dedupKey: 'cpp::q1::ptr::dangling',
    subject: 'cpp' as const,
    questionId: 'q1',
    skillId: 'ptr',
    trapType: 'dangling',
    prompt: 'Con trỏ null',
    wrongAnswer: 'A',
    correctAnswer: 'B',
    explanation: 'Giải thích',
    repeatCount: 1,
    lastSeenAt: '2026-12-10T00:00:00.000Z',
  };
  const v3Res = sanitizeProgressV3State(
    {
      mistakeBank: [null, { broken: true }, validMistake],
    },
    createDefaultProgressV3State('2026-12-14')
  );
  assert.equal(v3Res.state.mistakeBank.length, 1);
  assert.equal(v3Res.state.mistakeBank[0].dedupKey, validMistake.dedupKey);
  assert.equal(v3Res.quarantined.length, 2);
});

test('W05-W06: MemoryStorageDriver enforces atomic generation switch, stale fencing, and restoreInProgress persist barrier', async () => {
  await withMockBrowserWindow(async () => {
    const driver = new MemoryStorageDriver();
    setActiveDriverForTests(driver);
    const boot = await initializeStorageBoot();
    assert.equal(boot.activeGeneration, 'G1');
    assert.equal(boot.activeRevision, 1);
    assert.equal(canPersist(), true);

    setRestoreInProgress(true);
    assert.equal(canPersist(), false);
    setRestoreInProgress(false);
    assert.equal(canPersist(), true);

    // Failed atomic switch preserves G1/revision 1 untouched
    driver.failNextAtomicSwitch = true;
    await assert.rejects(
      () =>
        commitGenerationSnapshot({
          nextGeneration: 'G2',
          records: [{ store: 'profile', key: LS_KEY, value: { broken: true } }],
        }),
      /Simulated atomic generation write failure/i
    );
    const metaAfterFail = await driver.get<{ activeGeneration: string; revision: number }>(
      'meta',
      'generations'
    );
    assert.equal(metaAfterFail?.activeGeneration, 'G1');
    assert.equal(metaAfterFail?.revision, 1);

    // Stale generation fence rejects out-of-date writer
    await assert.rejects(
      () =>
        driver.switchGenerationAtomic({
          expectedActiveGeneration: 'G999',
          nextGeneration: 'G2',
          records: [],
        }),
      /Stale generation fence/i
    );
  });
});
