import assert from 'node:assert/strict';

import { CURRICULUM_LESSONS } from '../src/data/curriculumData';
import { CPP_ARENA_PROBLEMS } from '../src/data/cppPracticeArenaData';
import { CPP_SEMESTER_BRIDGE_PROBLEMS } from '../src/data/cppSemesterBridgeData';
import {
  HOLISTIC_CLUSTERS,
  HOLISTIC_LESSONS,
} from '../src/data/holisticDevelopmentData';
import { TOEIC_B1_BRIDGE_LESSONS } from '../src/data/toeicPhaB1BridgeLessons';
import { TOEIC_B1_LISTENING_SETS } from '../src/data/toeicPhaB1ListeningData';
import {
  TOEIC_B1_READING_BANK,
  TOEIC_MINI_TEST_CATALOG,
} from '../src/data/toeicPhaB1TestsData';
import {
  TOEIC_B1_ALL_VOCAB,
  TOEIC_B1_VOCAB_PACKS,
} from '../src/data/toeicPhaB1VocabData';

function main() {
  const curriculumIds = new Set(CURRICULUM_LESSONS.map((l) => l.id));
  assert.equal(curriculumIds.size, CURRICULUM_LESSONS.length, 'Curriculum lesson IDs must be unique');
  assert.equal(CURRICULUM_LESSONS.length, 85, `Expected 85 total lessons, got ${CURRICULUM_LESSONS.length}`);

  const byTrack = (id: string) => CURRICULUM_LESSONS.filter((l) => l.trackId === id).length;
  assert.equal(byTrack('cpp'), 22, 'Expected 22 C++ lessons');
  assert.equal(byTrack('toeic'), 23, 'Expected 23 TOEIC lessons');
  assert.equal(byTrack('web'), 8, 'Expected 8 Web lessons');
  assert.equal(byTrack('self'), 5, 'Expected 5 Self lessons');
  assert.equal(byTrack('calculus'), 17, 'Expected 17 Calculus lessons');
  assert.equal(byTrack('discrete'), 10, 'Expected 10 Discrete lessons');

  for (let i = 1; i <= 12; i++) {
    assert.equal(curriculumIds.has(`cpp-${i}`), true, `Missing legacy V2 ID cpp-${i}`);
  }
  const legacyToeicV2 = [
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
  for (const id of legacyToeicV2) {
    assert.equal(curriculumIds.has(id), true, `Missing legacy V2 TOEIC ID ${id}`);
  }

  assert.equal(CPP_ARENA_PROBLEMS.length, 70, `Expected 70 Arena problems, got ${CPP_ARENA_PROBLEMS.length}`);
  assert.equal(new Set(CPP_ARENA_PROBLEMS.map((p) => p.id)).size, 70, 'Arena IDs must be unique');
  assert.equal(CPP_SEMESTER_BRIDGE_PROBLEMS.length, 22, `Expected 22 CS101 bridge problems, got ${CPP_SEMESTER_BRIDGE_PROBLEMS.length}`);
  assert.equal(new Set(CPP_SEMESTER_BRIDGE_PROBLEMS.map((p) => p.id)).size, 22, 'Bridge IDs must be unique');
  const bridgeTests = CPP_SEMESTER_BRIDGE_PROBLEMS.reduce((s, p) => s + p.testCases.length, 0);
  assert.ok(bridgeTests >= 44, `Expected >= 44 bridge tests, got ${bridgeTests}`);
  for (let i = 1; i <= 15; i++) {
    const id = `cpp-b1-p${String(i).padStart(2, '0')}`;
    assert.equal(CPP_ARENA_PROBLEMS.some((p) => p.id === id), true, `Missing Arena B1 problem ${id}`);
  }

  const arenaTests = CPP_ARENA_PROBLEMS.reduce((s, p) => s + p.testCases.length, 0);
  const curriculumCodeTests = CURRICULUM_LESSONS.flatMap((l) => l.exercises).reduce(
    (s, ex) => s + (ex.codeExercise?.testCases.length ?? 0),
    0
  );
  assert.ok(arenaTests >= 368, `Expected >= 368 Arena tests, got ${arenaTests}`);
  assert.ok(curriculumCodeTests >= 121, `Expected >= 121 curriculum code tests, got ${curriculumCodeTests}`);

  assert.equal(HOLISTIC_CLUSTERS.length, 15, 'Expected 15 Holistic clusters');
  assert.equal(HOLISTIC_LESSONS.length, 24, 'Expected 24 Holistic lessons');
  assert.equal(new Set(HOLISTIC_LESSONS.map((l) => l.id)).size, 24);
  const hQuiz = HOLISTIC_LESSONS.reduce((s, l) => s + l.quiz.length, 0);
  const hTransfer = HOLISTIC_LESSONS.reduce((s, l) => s + l.transferCheck.length, 0);
  assert.equal(hQuiz, 120, 'Expected 120 Holistic quiz items');
  assert.equal(hTransfer, 120, 'Expected 120 Holistic transfer items');

  assert.equal(TOEIC_B1_VOCAB_PACKS.length, 8);
  assert.equal(TOEIC_B1_ALL_VOCAB.length, 144);
  assert.equal(TOEIC_B1_BRIDGE_LESSONS.length, 4);
  assert.equal(TOEIC_B1_LISTENING_SETS.length, 30);
  assert.equal(
    TOEIC_B1_LISTENING_SETS.reduce((s, x) => s + x.questions.length, 0),
    48
  );
  assert.equal(TOEIC_B1_READING_BANK.length, 75);
  assert.deepEqual(
    TOEIC_MINI_TEST_CATALOG.map((t) => t.questions.length),
    [14, 28, 28, 40]
  );

  console.log(
    `[audit:ids] PASS — 28 V2 IDs preserved, ${CURRICULUM_LESSONS.length} lessons, ${CPP_ARENA_PROBLEMS.length} Arena (${arenaTests} tests + ${curriculumCodeTests} code tests), ${HOLISTIC_LESSONS.length} Holistic (${hQuiz}+${hTransfer}), TOEIC B1 OK.`
  );
}

main();
