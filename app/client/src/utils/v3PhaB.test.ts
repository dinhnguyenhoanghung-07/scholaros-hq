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
  computeHolisticLessonLevel,
  createDefaultDevelopmentProgressV1,
  loadDevelopmentProgressSafe,
  recordHolisticQuizScore,
  recordHolisticTransferCheck,
  toggleHolisticChallengeDay,
} from './developmentProgressStorage';
import { loadProgressV3State } from './progressV3Storage';
import { loadSkillTracksSafe, saveSkillTracks } from './skillsStorage';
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
    let state = createDefaultDevelopmentProgressV1();
    assert.equal(
      computeHolisticLessonLevel(undefined, state.lessons['dev-s01-l01'], '2026-12-13'),
      'not_started'
    );

    state = recordHolisticQuizScore('dev-s01-l01', '1.0', 4, 5);
    assert.equal(
      computeHolisticLessonLevel(undefined, state.lessons['dev-s01-l01'], '2026-12-13'),
      'learned'
    );

    // Toggle Day 1 and Day 2 on the same VN date -> streak stays deduped
    state = toggleHolisticChallengeDay('dev-s01-l01', '1.0', 'd1', '2026-12-13');
    state = toggleHolisticChallengeDay('dev-s01-l01', '1.0', 'd2', '2026-12-13');
    const streakAfterTwoToggles = loadProgressV3State().streak.activeDateKeys;
    assert.equal(streakAfterTwoToggles.filter((d) => d === '2026-12-13').length, 1);

    for (let d = 3; d <= 5; d++) {
      state = toggleHolisticChallengeDay('dev-s01-l01', '1.0', `d${d}`, `2026-12-1${d}`);
    }
    assert.equal(
      computeHolisticLessonLevel(undefined, state.lessons['dev-s01-l01'], '2026-12-15'),
      'practiced'
    );

    state = recordHolisticTransferCheck('dev-s01-l01', '1.0', 5, 5, '2026-12-16');
    assert.equal(
      computeHolisticLessonLevel(undefined, state.lessons['dev-s01-l01'], '2026-12-16'),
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
