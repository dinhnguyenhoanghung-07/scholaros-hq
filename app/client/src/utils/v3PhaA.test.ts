import assert from 'node:assert/strict';
import test from 'node:test';

import { CURRICULUM_LESSONS } from '../data/curriculumData';
import { CPP_V2_EXTRA_LESSONS } from '../data/cppCurriculumV2Expansion';
import {
  computeMasteryRatioForIds,
  createDefaultProgressV3State,
  isRecoveryModeNeeded,
  recordStudyDayInStreak,
  rolloverStreakState,
  upsertMistakeRecordV3,
} from './progressV3Storage';
import { CPP_ARENA_PROBLEMS } from '../data/cppPracticeArenaData';
import { CPP_TRACE_SAMPLES } from '../data/cppV3FoundationData';
import { TOEIC_LISTENING_DRILLS } from '../data/toeicV3FoundationData';
import { buildTrapPrompt } from '../components/learning/AskTrapButton';
import { buildCloze, scoreDictationAnswer, toeicAudioController } from './toeicAudioAndDictation';
import { computeSubjectGoalSnapshot } from './subjectGoalProgress';
import { createSeedSubjects } from './subjectsStorage';
import { getVietnamDateKey } from './vietnamDate';

test('Preserves all 28 legacy V2 curriculum and checkpoint IDs intact', () => {
  const idSet = new Set(CURRICULUM_LESSONS.map((l) => l.id));
  assert.equal(idSet.size, CURRICULUM_LESSONS.length, 'Curriculum IDs must also be unique');

  for (let i = 1; i <= 12; i++) {
    assert.equal(idSet.has(`cpp-${i}`), true, `Missing legacy C++ V2 lesson cpp-${i}`);
  }

  const expectedToeicV2Ids = [
    'toeic-01-tenses-svo',
    'toeic-02-parts-of-speech-part5',
    'toeic-03-phonetics-part1-part2',
    'toeic-04-relative-passive',
    'toeic-05-conjunctions-part6',
    'toeic-06-part7-single-passage',
    'toeic-07-part3-part4-traps',
    'toeic-08-part7-double-triple',
    'toeic-09-business-collocations',
    'toeic-10-advanced-grammar-800',
    'toeic-11-time-management-120min',
    'toeic-12-final-sprint-800-mock',
    'toeic-check-1',
    'toeic-check-2',
    'toeic-check-3',
    'toeic-check-4',
  ];

  for (const id of expectedToeicV2Ids) {
    assert.equal(idSet.has(id), true, `Missing legacy TOEIC V2 lesson ${id}`);
  }
});

test('Interleaves TOEIC checkpoints directly after their respective chapters and registers V3 Stage 0 + Bridges', () => {
  const toeicIds = CURRICULUM_LESSONS.filter((l) => l.trackId === 'toeic').map((l) => l.id);

  assert.equal(
    toeicIds.indexOf('toeic-check-1'),
    toeicIds.indexOf('toeic-03-phonetics-part1-part2') + 1
  );
  assert.equal(
    toeicIds.indexOf('toeic-check-2'),
    toeicIds.indexOf('toeic-06-part7-single-passage') + 1
  );
  assert.equal(
    toeicIds.indexOf('toeic-check-3'),
    toeicIds.indexOf('toeic-09-business-collocations') + 1
  );
  assert.equal(
    toeicIds.indexOf('toeic-check-4'),
    toeicIds.indexOf('toeic-12-final-sprint-800-mock') + 1
  );

  for (const v3ToeicId of [
    'toeic-00-01-ipa-svo-greetings',
    'toeic-00-02-present-past-nouns',
    'toeic-00-03-numbers-time-listening',
  ]) {
    assert.equal(toeicIds.includes(v3ToeicId), true, `Missing TOEIC V3 Stage 0 lesson ${v3ToeicId}`);
  }

  const cppIds = CURRICULUM_LESSONS.filter((l) => l.trackId === 'cpp').map((l) => l.id);
  for (const v3CppId of [
    'cpp-0-01-setup-errors',
    'cpp-0-02-dry-run-trace',
    'cpp-0-03-cli-mini-project',
    'cpp-bridge-loop-array',
    'cpp-bridge-func-ref',
  ]) {
    assert.equal(cppIds.includes(v3CppId), true, `Missing C++ V3 lesson ${v3CppId}`);
  }
});

test('Fixes cpp-11-e2 test case #2 expected output to 4', () => {
  const cpp11 = CPP_V2_EXTRA_LESSONS.find((l) => l.id === 'cpp-11');
  assert.ok(cpp11, 'cpp-11 lesson must exist');
  const ex = cpp11.exercises.find((e) => e.id === 'cpp-11-e2');
  assert.ok(ex?.codeExercise, 'cpp-11-e2 codeExercise must exist');
  assert.equal(ex.codeExercise.testCases[1]?.expectedOutput, '4');
});

test('Vietnam timezone helper, streak rollover with Freeze, and 2-day Recovery Mode', () => {
  assert.match(getVietnamDateKey(new Date('2026-06-15T18:00:00.000Z')), /^2026-06-16$/);

  const base = createDefaultProgressV3State('2026-06-10');
  const day1 = recordStudyDayInStreak(base.streak, '2026-06-10');
  assert.equal(day1.current, 1);
  assert.deepEqual(day1.activeDateKeys, ['2026-06-10']);

  // Miss 2026-06-11, return on 2026-06-12 -> freeze bridges 2026-06-11 cleanly
  const rolledAfterOneMiss = rolloverStreakState(day1, '2026-06-12');
  assert.equal(rolledAfterOneMiss.current, 1);
  assert.equal(rolledAfterOneMiss.freezeLeft, 1);
  assert.deepEqual(rolledAfterOneMiss.frozenDateKeys, ['2026-06-11']);
  assert.equal(rolledAfterOneMiss.activeDateKeys.includes('2026-06-11'), false);

  // Gap of 2+ days since last active triggers Recovery Mode
  assert.equal(isRecoveryModeNeeded(day1, '2026-06-12'), true);
  assert.equal(isRecoveryModeNeeded(day1, '2026-06-10'), false);
});

test('Deduplicates mistakeBank records by (subject, questionId, skillId, trapType)', () => {
  const first = upsertMistakeRecordV3([], {
    subject: 'toeic',
    questionId: 'tdrill-p2-01',
    skillId: 'toeic.part2.wh-question',
    trapType: 'indirect-answer',
    prompt: 'When will the printer arrive?',
    wrongAnswer: 'Yes, it is new.',
    correctAnswer: 'The supplier has not confirmed yet.',
    explanation: 'Avoid Yes/No on Wh-questions',
  });
  assert.equal(first.length, 1);
  assert.equal(first[0].repeatCount, 1);

  const second = upsertMistakeRecordV3(first, {
    subject: 'toeic',
    questionId: 'tdrill-p2-01',
    skillId: 'toeic.part2.wh-question',
    trapType: 'indirect-answer',
    prompt: 'When will the printer arrive?',
    wrongAnswer: 'In the meeting room.',
    correctAnswer: 'The supplier has not confirmed yet.',
    explanation: 'Avoid Yes/No on Wh-questions',
  });
  assert.equal(second.length, 1);
  assert.equal(second[0].repeatCount, 2);
});

test('Mastery separates independent solves from hint-used or solution-viewed solves', () => {
  const ratio = computeMasteryRatioForIds('cpp-1', ['e1', 'e2', 'e3', 'e4'], {
    'cpp-1': {
      independentSolvedIds: ['e1', 'e2'],
      hintUsedIds: ['e3'],
      solutionViewedIds: ['e4'],
    },
  });
  assert.equal(ratio.independentCount, 2);
  assert.equal(ratio.totalCount, 4);
  assert.equal(ratio.percent, 50);
});

test('Dictation scorer ignores punctuation/case yet penalizes scrambled word order', () => {
  const exactNormalized = scoreDictationAnswer(
    'Please check the meeting schedule!',
    'please check the meeting schedule'
  );
  assert.equal(exactNormalized.accuracyPercent, 100);
  assert.equal(exactNormalized.matchedCount, exactNormalized.totalWords);
  assert.equal(exactNormalized.missingWords.length, 0);

  const scrambled = scoreDictationAnswer(
    'Please check the meeting schedule',
    'schedule meeting the check please'
  );
  assert.ok(scrambled.accuracyPercent < 100, `Scrambled order must be penalized, got ${scrambled.accuracyPercent}`);
});

test('Subject goal progress disables fake TOEIC linear score and includes Stage 0 for C++ & TOEIC', () => {
  const seedSubjects = createSeedSubjects();
  const toeicSubj = seedSubjects.find((s) => s.curriculumTrackId === 'toeic');
  const cppSubj = seedSubjects.find((s) => s.curriculumTrackId === 'cpp');
  assert.ok(toeicSubj, 'Seeded TOEIC subject must exist');
  assert.ok(cppSubj, 'Seeded C++ subject must exist');

  const toeicSnap = computeSubjectGoalSnapshot(toeicSubj, {
    completedCurriculumIds: ['toeic-01-tenses-svo'],
    lessonProgressMap: {},
    importedLessons: [],
    cppSolvedIds: [],
  });
  assert.equal(toeicSnap.toeicScore, null);
  assert.equal(toeicSnap.toeicScoreLabel, null);
  assert.equal(
    toeicSnap.stages.some((st) => st.id === 'toeic-ch0'),
    true
  );

  const cppSnap = computeSubjectGoalSnapshot(cppSubj, {
    completedCurriculumIds: [],
    lessonProgressMap: {},
    importedLessons: [],
    cppSolvedIds: [],
  });
  assert.equal(
    cppSnap.stages.some((st) => st.id === 'cpp-goal-0'),
    true
  );
});

test('Dictation expands numbers and contractions symmetrically, including curly apostrophes', () => {
  for (const [written, spoken] of [
    ["IT’S 15, don't panic!", 'It is fifteen do not panic'],
    ["We'll meet at 9 A.M.", 'we will meet at nine am'],
    ["They’re 25 and can’t attend.", 'they are twenty-five and cannot attend'],
    ["She won't be here; I haven't called.", 'she will not be here i have not called'],
    ["I'm 20. You've got 0.", 'i am twenty you have got zero'],
  ]) {
    assert.equal(scoreDictationAnswer(written, spoken).accuracyPercent, 100);
    assert.equal(scoreDictationAnswer(spoken, written).accuracyPercent, 100);
  }
  assert.equal(scoreDictationAnswer('50', 'fifteen').accuracyPercent, 0);
  assert.equal(scoreDictationAnswer('it is', 'its').accuracyPercent, 0);
  assert.equal(scoreDictationAnswer('15 9', 'nine fifteen').accuracyPercent, 50);
});

test('Cloze masks whole keywords in transcript order and scores only the gaps', () => {
  for (const drill of TOEIC_LISTENING_DRILLS) {
    const cloze = buildCloze(drill.audioText, drill.clozeKeywords);
    assert.ok(cloze.count >= 1 && cloze.count <= 3);
    assert.equal(cloze.count, drill.clozeKeywords.length);
    assert.equal(cloze.target.toLowerCase(), drill.clozeKeywords.join(' ').toLowerCase());
    assert.equal(cloze.prompt.split('____').length - 1, cloze.count);
  }
  const { prompt, target } = buildCloze('At fifteen minutes past nine.', ['nine', 'fifteen', 'in']);
  assert.equal(prompt, 'At ____ minutes past ____.');
  assert.equal(scoreDictationAnswer('15 9', target).accuracyPercent, 100);
  assert.equal(scoreDictationAnswer('15', target).accuracyPercent, 50);
});

test('Late TTS and rejected audio callbacks cannot interrupt a newer playback', async () => {
  const spoken: SpeechSynthesisUtterance[] = [];
  const synth = {
    getVoices: () => [],
    speak: (utter: SpeechSynthesisUtterance) => spoken.push(utter),
    cancel: () => {},
  };
  let rejectPlay!: () => void;
  class FakeAudio {
    play() { return new Promise<void>((_, reject) => { rejectPlay = reject; }); }
    pause() {}
  }
  const fakeBrowser = {
    window: { speechSynthesis: synth },
    SpeechSynthesisUtterance: class {},
    Audio: FakeAudio,
  };
  const previous = Object.getOwnPropertyDescriptors(globalThis);
  Object.assign(globalThis, fakeBrowser);
  let callbacks = 0;
  const onError = () => { callbacks++; };
  let updates = 0;
  const unsubscribe = toeicAudioController.subscribe(() => { updates++; });
  try {
    toeicAudioController.play({ text: 'first', onError, onEnded: onError });
    toeicAudioController.play({ text: 'second', audioUrl: 'sample.mp3', onError });
    toeicAudioController.play({ text: 'third' });
    spoken[0].onerror?.(new Event('error') as SpeechSynthesisErrorEvent);
    spoken[0].onend?.(new Event('end') as SpeechSynthesisEvent);
    rejectPlay();
    await Promise.resolve();
    assert.equal(toeicAudioController.isPlaying, true);
    assert.equal(callbacks, 0);
    unsubscribe();
    const before = updates;
    spoken[1].onend?.(new Event('end') as SpeechSynthesisEvent);
    assert.equal(toeicAudioController.isPlaying, false);
    assert.equal(updates, before);
  } finally {
    unsubscribe();
    toeicAudioController.stop();
    for (const key of Object.keys(fakeBrowser)) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key]);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});

test('Every Trace opens a real Arena problem and the CLI keeps beginner scaffolding', () => {
  for (const sample of Object.values(CPP_TRACE_SAMPLES)) {
    assert.ok(CURRICULUM_LESSONS.some((l) => l.id === sample.id));
    assert.ok(CPP_ARENA_PROBLEMS.some((p) => p.id === sample.practiceProblemId));
  }
  const cli = CURRICULUM_LESSONS.find((l) => l.id === 'cpp-0-03-cli-mini-project');
  const exercise = cli?.exercises[0].codeExercise;
  assert.ok(exercise);
  assert.match(exercise.starterCode, /setprecision\(2\)/);
  assert.doesNotMatch(exercise.sampleSolution, /\b(for|while|switch|vector)\b|\[/);
  assert.ok(exercise.testCases.some((tc) => tc.expectedOutput === 'ERROR_DIV_ZERO'));
});

test('Trap prompt includes item metadata and the live code or learner answer', () => {
  const item = { questionId: 'tm1-p1-1', skillId: 'toeic.part1.action', trapType: 'vocab', prompt: 'What?' };
  const message = buildTrapPrompt({ ...item, wrongAnswer: 'My answer' });
  for (const value of [...Object.values(item), 'My answer']) assert.ok(message.includes(value));
  assert.match(buildTrapPrompt({ ...item, code: 'int sum = 42;' }), /int sum = 42;/);
});
