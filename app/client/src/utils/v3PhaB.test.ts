import assert from 'node:assert/strict';
import test from 'node:test';

import { CURRICULUM_LESSONS } from '../data/curriculumData';
import { CPP_ARENA_PROBLEMS } from '../data/cppPracticeArenaData';
import { CPP_B1_ARENA_PROBLEMS, CPP_B1_LESSONS } from '../data/cppPhaB1Data';
import { CPP_TRACE_SAMPLES } from '../data/cppV3FoundationData';
import {
  HOLISTIC_CLUSTERS,
  HOLISTIC_LESSONS,
} from '../data/holisticDevelopmentData';
import { TOEIC_B1_BRIDGE_LESSONS } from '../data/toeicPhaB1BridgeLessons';
import { TOEIC_B1_LISTENING_SETS } from '../data/toeicPhaB1ListeningData';
import {
  TOEIC_B1_READING_BANK,
  TOEIC_MINI_TEST_CATALOG,
} from '../data/toeicPhaB1TestsData';
import {
  TOEIC_B1_ALL_VOCAB,
  TOEIC_B1_VOCAB_PACKS,
} from '../data/toeicPhaB1VocabData';
import { BACKUP_STORAGE_KEYS } from './backupStorage';
import {
  DEVELOPMENT_PROGRESS_STORAGE_KEY,
  computeHolisticLessonLevel,
  saveDevelopmentProgress,
  createDefaultDevelopmentProgressV1,
  loadDevelopmentProgressSafe,
  recordHolisticQuizScore,
  recordHolisticTransferCheck,
  toggleHolisticChallengeDay,
} from './developmentProgressStorage';
import { loadProgressV3State } from './progressV3Storage';
import { SKILLS_STORAGE_KEY, loadSkillTracksSafe, saveSkillTracks } from './skillsStorage';
import { buildCloze } from './toeicAudioAndDictation';

function withMockLocalStorage(fn: (store: Map<string, string>) => void) {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as Record<string, unknown>).window;
  const fakeWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
    dispatchEvent: () => true,
  };
  (globalThis as Record<string, unknown>).window = fakeWindow;
  try {
    fn(store);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
  }
}

test('Preserves legacy V2 + Pha A IDs while adding Pha B curriculum & 70 Arena problems', () => {
  const curriculumIds = new Set(CURRICULUM_LESSONS.map((l) => l.id));
  assert.equal(curriculumIds.size, CURRICULUM_LESSONS.length, 'Curriculum IDs must remain unique');

  for (let i = 1; i <= 12; i++) {
    assert.equal(curriculumIds.has(`cpp-${i}`), true);
  }
  for (const id of ['toeic-check-1', 'toeic-check-2', 'toeic-check-3', 'toeic-check-4']) {
    assert.equal(curriculumIds.has(id), true);
  }

  assert.equal(CPP_B1_ARENA_PROBLEMS.length, 15);
  assert.equal(CPP_ARENA_PROBLEMS.length, 70);
  const arenaIds = new Set(CPP_ARENA_PROBLEMS.map((p) => p.id));
  assert.equal(arenaIds.size, 70, 'All 70 Arena IDs must be unique');

  for (const p of CPP_B1_ARENA_PROBLEMS) {
    assert.ok(p.testCases.length >= 8, `${p.id} must have >= 8 test cases`);
    assert.ok(p.solutionCode.trim().length > 40, `${p.id} must have C++ solutionCode`);
  }

  assert.equal(CPP_B1_LESSONS.length, 5);
  for (const l of CPP_B1_LESSONS) {
    assert.equal(curriculumIds.has(l.id), true, `Missing registered C++ B1 lesson ${l.id}`);
  }
  const traceDebugMcqs = CPP_B1_LESSONS.flatMap((l) => l.exercises).filter((e) => Boolean(e.mcqExercise));
  assert.ok(traceDebugMcqs.length >= 10, `Expected >= 10 trace/debug MCQs, got ${traceDebugMcqs.length}`);

  for (const sample of Object.values(CPP_TRACE_SAMPLES)) {
    assert.equal(curriculumIds.has(sample.id), true, `Invalid trace lesson ${sample.id}`);
    assert.equal(arenaIds.has(sample.practiceProblemId), true, `Invalid trace Arena ${sample.practiceProblemId}`);
  }
});

test('B0-02: loadSkillTracksSafe preserves corrupt JSON and requires explicit backup confirmation before overwrite', () => {
  withMockLocalStorage((store) => {
    store.set('scholaros_skills_hub_v1', '{broken-json');
    const safe = loadSkillTracksSafe();
    assert.equal(safe.tracks.length, 0);
    assert.equal(safe.corruptedRaw, '{broken-json');

    // Silent save must be refused while corrupt data exists
    const refused = saveSkillTracks([]);
    assert.equal(refused, false);
    assert.equal(store.get('scholaros_skills_hub_v1'), '{broken-json');

    // Explicit overwrite creates backup before resetting
    const ok = saveSkillTracks([], { allowOverwriteCorruption: true });
    assert.equal(ok, true);
    assert.equal(store.get('scholaros_skills_hub_v1_corrupt_backup'), '{broken-json');
    assert.equal(store.get('scholaros_skills_hub_v1'), '[]');
  });
});

test('B0-06: developmentProgressStorage tracks 3 levels, dedupes VN dates, and registers in backup keys', () => {
  assert.equal(BACKUP_STORAGE_KEYS.includes('scholaros_development_progress_v1'), true);

  withMockLocalStorage(() => {
    let state: ReturnType<typeof recordHolisticQuizScore> = createDefaultDevelopmentProgressV1();
    assert.equal(
      computeHolisticLessonLevel(undefined, state.lessons['dev-s01-l01'], '2026-12-13'),
      'not_started'
    );

    state = recordHolisticQuizScore('dev-s01-l01', '1.0', 4, 5);
    assert.ok(state);
    assert.equal(
      computeHolisticLessonLevel(undefined, state.lessons['dev-s01-l01'], '2026-12-13'),
      'learned'
    );

    // Toggle Day 1 and Day 2 on the same VN date -> streak stays deduped
    state = toggleHolisticChallengeDay('dev-s01-l01', '1.0', 'd1', '2026-12-13');
    assert.ok(state);
    state = toggleHolisticChallengeDay('dev-s01-l01', '1.0', 'd2', '2026-12-13');
    assert.ok(state);
    const streakAfterTwoToggles = loadProgressV3State().streak.activeDateKeys;
    assert.equal(streakAfterTwoToggles.filter((d) => d === '2026-12-13').length, 1);

    for (let d = 3; d <= 5; d++) {
      state = toggleHolisticChallengeDay('dev-s01-l01', '1.0', `d${d}`, `2026-12-1${d + 1}`);
      assert.ok(state);
    }
    // Only 4 distinct dates ('13', '14', '15', '16') -> still 'learned', not 'practiced'
    assert.equal(
      computeHolisticLessonLevel(undefined, state.lessons['dev-s01-l01'], '2026-12-16'),
      'learned'
    );
    state = toggleHolisticChallengeDay('dev-s01-l01', '1.0', 'd6', '2026-12-17');
    assert.ok(state);
    assert.equal(
      computeHolisticLessonLevel(undefined, state.lessons['dev-s01-l01'], '2026-12-17'),
      'practiced'
    );

    assert.equal(recordHolisticTransferCheck('dev-s01-l01', '1.0', 5, 5, '2026-12-19'), null);
    assert.equal(loadDevelopmentProgressSafe().state.lessons['dev-s01-l01'].transferCheck?.attempts, 0);
    state = recordHolisticTransferCheck('dev-s01-l01', '1.0', 4, 5, '2026-12-20');
    assert.ok(state);
    assert.equal(
      computeHolisticLessonLevel(undefined, state.lessons['dev-s01-l01'], '2026-12-20'),
      'applied'
    );

    assert.equal(loadDevelopmentProgressSafe().corruptedRaw, null);
  });
});

test('Mảng 1 Phát triển toàn diện: 15 clusters, 24 complete lessons & official tax/law citations', () => {
  assert.equal(HOLISTIC_CLUSTERS.length, 15);
  assert.equal(HOLISTIC_CLUSTERS.filter((c) => c.pillar === 'skills').length, 8);
  assert.equal(HOLISTIC_CLUSTERS.filter((c) => c.pillar === 'foundations').length, 7);
  assert.equal(HOLISTIC_LESSONS.length, 24);

  const ids = new Set(HOLISTIC_LESSONS.map((l) => l.id));
  assert.equal(ids.size, 24, 'Holistic lesson IDs must be unique');

  for (const lesson of HOLISTIC_LESSONS) {
    assert.equal(lesson.quiz.length, 5, `${lesson.id} must have 5 quiz items`);
    assert.equal(lesson.challenge7Days.days.length, 7, `${lesson.id} must have 7 challenge days`);
    assert.equal(lesson.transferCheck.length, 5, `${lesson.id} must have 5 transferCheck items`);
    assert.ok(lesson.sm2Cards.length >= 3, `${lesson.id} must have >= 3 SM-2 cards`);
    if (lesson.clusterId === 'dev-k01') {
      assert.ok(lesson.sources && lesson.sources.length >= 1, `${lesson.id} must cite official VN legal/tax sources`);
      assert.ok(Boolean(lesson.lastVerifiedAt), `${lesson.id} must set lastVerifiedAt`);
    }
  }
});

test('TOEIC B1: 144 unique vocab, 4 bridge lessons (40 MCQ), 30 listening sets, 75 reading, 4 catalog tests', () => {
  assert.equal(TOEIC_B1_VOCAB_PACKS.length, 8);
  for (const pack of TOEIC_B1_VOCAB_PACKS) {
    assert.equal(pack.words.length, 18, `${pack.id} must have 18 words`);
  }
  assert.equal(TOEIC_B1_ALL_VOCAB.length, 144);
  assert.equal(new Set(TOEIC_B1_ALL_VOCAB.map((w) => w.id)).size, 144);
  assert.equal(new Set(TOEIC_B1_ALL_VOCAB.map((w) => w.word.toLowerCase())).size, 144);

  assert.equal(TOEIC_B1_BRIDGE_LESSONS.length, 4);
  const bridgeMcqCount = TOEIC_B1_BRIDGE_LESSONS.reduce((s, l) => s + l.exercises.length, 0);
  assert.equal(bridgeMcqCount, 40);

  // Listening: 30 sets = 48 questions (P1=6, P2=15 with 3 opts, P3=5x3, P4=4x3)
  assert.equal(TOEIC_B1_LISTENING_SETS.length, 30);
  const p1 = TOEIC_B1_LISTENING_SETS.filter((s) => s.part === 1);
  const p2 = TOEIC_B1_LISTENING_SETS.filter((s) => s.part === 2);
  const p3 = TOEIC_B1_LISTENING_SETS.filter((s) => s.part === 3);
  const p4 = TOEIC_B1_LISTENING_SETS.filter((s) => s.part === 4);
  assert.equal(p1.length, 6);
  assert.equal(p2.length, 15);
  assert.equal(p3.length, 5);
  assert.equal(p4.length, 4);
  for (const s of p2) {
    assert.equal(s.questions[0].options.length, 3, `Part 2 item ${s.id} must have strictly 3 options A/B/C`);
  }
  for (const s of [...p3, ...p4]) {
    assert.equal(s.questions.length, 3, `Part ${s.part} set ${s.id} must group 3 questions under 1 audio`);
  }
  const totalListenQ = TOEIC_B1_LISTENING_SETS.reduce((sum, s) => sum + s.questions.length, 0);
  assert.equal(totalListenQ, 48);

  for (const s of TOEIC_B1_LISTENING_SETS) {
    const cloze = buildCloze(s.audioText, s.clozeKeywords);
    assert.equal(cloze.count, s.clozeKeywords.length, `Cloze mismatch on ${s.id}`);
    assert.equal(cloze.target.toLowerCase(), s.clozeKeywords.join(' ').toLowerCase(), `Cloze order mismatch on ${s.id}`);
  }

  // Reading: 75 items (P5=35, P6=20, P7=20)
  assert.equal(TOEIC_B1_READING_BANK.length, 75);
  assert.equal(TOEIC_B1_READING_BANK.filter((q) => q.part === 5).length, 35);
  assert.equal(TOEIC_B1_READING_BANK.filter((q) => q.part === 6).length, 20);
  assert.equal(TOEIC_B1_READING_BANK.filter((q) => q.part === 7).length, 20);

  // Catalog: 4 exams (14, 28, 28, 40)
  assert.equal(TOEIC_MINI_TEST_CATALOG.length, 4);
  assert.deepEqual(
    TOEIC_MINI_TEST_CATALOG.map((t) => t.questions.length),
    [14, 28, 28, 40]
  );
  for (const exam of TOEIC_MINI_TEST_CATALOG.slice(1)) {
    for (const q of exam.questions.filter((item) => item.part === 2)) {
      assert.equal(q.options.length, 3, `${exam.id}:${q.id} Part 2 must have 3 options`);
    }
  }
});

test('Blocked storage must not throw on read or permit writes', () => {
  withMockLocalStorage(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } });
    assert.equal(loadSkillTracksSafe().unavailable, true);
    assert.equal(loadDevelopmentProgressSafe().unavailable, true);
    assert.equal(saveSkillTracks([]), false);
    assert.equal(recordHolisticQuizScore('test', '1', 5, 5), null);
  });
});

test('Invalid nested records and failed backups preserve original bytes and streak', () => {
  withMockLocalStorage(store => {
    for (const raw of ['', '[null]', '[{"id":"x","name":"X"}]']) {
      store.set(SKILLS_STORAGE_KEY, raw);
      assert.equal(loadSkillTracksSafe().corruptedRaw, raw);
      assert.equal(saveSkillTracks([]), false);
      assert.equal(store.get(SKILLS_STORAGE_KEY), raw);
    }
    const raw = JSON.stringify({ schemaVersion: 1, lessons: { x: { contentVersion: '1', challenge: {} } } });
    store.set(DEVELOPMENT_PROGRESS_STORAGE_KEY, raw);
    assert.equal(loadDevelopmentProgressSafe().corruptedRaw, raw);
    assert.equal(toggleHolisticChallengeDay('x', '1', 'd1'), null);
    assert.equal(store.size, 2);
    window.localStorage.setItem = (key, value) => {
      if (key.endsWith('_corrupt_backup')) throw new Error('quota');
      store.set(key, value);
    };
    assert.equal(saveSkillTracks([], { allowOverwriteCorruption: true }), false);
    assert.equal(saveDevelopmentProgress(createDefaultDevelopmentProgressV1(), { allowOverwriteCorruption: true }), false);
    assert.equal(store.get(DEVELOPMENT_PROGRESS_STORAGE_KEY), raw);
    assert.equal(store.get(SKILLS_STORAGE_KEY), '[{"id":"x","name":"X"}]');
  });
});

test('Micro-steps alone, failed quizzes and legacy early passes cannot unlock later levels', () => {
  withMockLocalStorage(() => {
    assert.equal(computeHolisticLessonLevel([true, true, false, false], undefined), 'not_started');
    assert.equal(recordHolisticTransferCheck('x', '1', 5, 5), null);
    for (let day = 1; day <= 5; day++) toggleHolisticChallengeDay('x', '1', 'd' + day, '2026-12-13');
    // 60% quiz cannot reach learned/practiced or unlock Transfer Check
    recordHolisticQuizScore('x', '1', 3, 5);
    assert.equal(computeHolisticLessonLevel(undefined, loadDevelopmentProgressSafe().state.lessons.x), 'not_started');
    assert.equal(recordHolisticTransferCheck('x', '1', 5, 5, '2026-12-20'), null);

    // 80% quiz with 5 same-day clicks stays 'learned' (cannot reach 'practiced' or unlock Transfer Check)
    const sameDayState = recordHolisticQuizScore('x', '1', 4, 5);
    assert.ok(sameDayState);
    assert.equal(computeHolisticLessonLevel(undefined, sameDayState.lessons.x), 'learned');
    assert.equal(recordHolisticTransferCheck('x', '1', 5, 5, '2026-12-20'), null);

    // 80% quiz + 5 distinct calendar days ('2026-12-13'..'2026-12-17') unlock 'practiced' and D+7 Transfer Check
    for (let day = 1; day <= 5; day++) {
      toggleHolisticChallengeDay('y', '1', 'd' + day, `2026-12-${12 + day}`);
    }
    const state = recordHolisticQuizScore('y', '1', 4, 5);
    assert.ok(state);
    assert.equal(computeHolisticLessonLevel(undefined, state.lessons.y), 'practiced');
    assert.ok(recordHolisticTransferCheck('y', '1', 5, 5, '2026-12-20'));
    const entry = loadDevelopmentProgressSafe().state.lessons.y;
    assert.ok(entry.transferCheck);
    entry.transferCheck.passedAt = '2026-12-19T16:59:59Z';
    entry.transferCheck.correctCount = entry.transferCheck.totalCount = 5;
    assert.equal(computeHolisticLessonLevel(undefined, entry, '2026-12-21'), 'practiced');
    entry.transferCheck.passedAt = '2026-12-19T17:00:00Z';
    assert.equal(computeHolisticLessonLevel(undefined, entry, '2026-12-20'), 'applied');
  });
});
