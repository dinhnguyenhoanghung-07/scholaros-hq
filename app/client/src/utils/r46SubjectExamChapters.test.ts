import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_CORE_EXAM_CHAPTERS,
  getSubjectExamChapter,
} from '../data/subjectExamChapters';
import { CPP_CURATED_EXAM_SETS } from '../data/cppExamSetsData';
import { CALCULUS_EXAM_PACKS } from '../data/calculusPracticeExamsData';
import { DISCRETE_EXAM_PACKS } from '../data/discretePracticeExamsData';
import { TOEIC_MINI_TEST_CATALOG } from '../data/toeicPhaB1TestsData';
import { CURRICULUM_LESSONS } from '../data/curriculumData';

test('R46: All 4 core subjects expose a Tổng hợp & Thi thử chapter with 4 verified mock exams each', () => {
  const cpp = getSubjectExamChapter('cpp', 'CS101', 'C++');
  const calc = getSubjectExamChapter('calculus', 'MATH101', 'Toán Cao Cấp');
  const disc = getSubjectExamChapter('discrete', 'MATH201', 'Toán Rời Rạc');
  const toeic = getSubjectExamChapter('toeic', 'ENG101', 'TOEIC');

  assert.equal(ALL_CORE_EXAM_CHAPTERS.length, 4);
  for (const ch of [cpp, calc, disc, toeic]) {
    assert.equal(ch.examCount, 4, `${ch.chapterTitle} must report 4 mock exams`);
    assert.ok(ch.items.some((i) => i.kind === 'synthesis'), `${ch.chapterTitle} needs synthesis item`);
    assert.equal(
      ch.items.filter((i) => i.kind === 'exam').length,
      4,
      `${ch.chapterTitle} must list all 4 mock exams`
    );
  }

  // Verify every deep-linked exam ID matches real data exports!
  const cppIds = new Set(CPP_CURATED_EXAM_SETS.map((s) => s.id));
  for (const item of cpp.items.filter((i) => i.action === 'cpp_curated_exam')) {
    assert.ok(item.targetId && cppIds.has(item.targetId), `Missing C++ exam ID: ${item.targetId}`);
  }

  const calcIds = new Set(CALCULUS_EXAM_PACKS.map((p) => p.id));
  for (const item of calc.items.filter((i) => i.targetTab === 'k26_exam')) {
    assert.ok(item.targetId && calcIds.has(item.targetId), `Missing Calculus exam ID: ${item.targetId}`);
  }

  const discIds = new Set(DISCRETE_EXAM_PACKS.map((p) => p.id));
  for (const item of disc.items.filter((i) => i.targetTab === 'k26_exam')) {
    assert.ok(item.targetId && discIds.has(item.targetId), `Missing Discrete exam ID: ${item.targetId}`);
  }

  const toeicIds = new Set(TOEIC_MINI_TEST_CATALOG.map((t) => t.id));
  for (const item of toeic.items.filter((i) => i.targetTab === 'exam')) {
    assert.ok(item.targetId && toeicIds.has(item.targetId), `Missing TOEIC test ID: ${item.targetId}`);
  }
});

test('R46: Web, Self-study and custom subjects also expose a Tổng hợp & Ôn tập chapter', () => {
  for (const [track, code, name] of [
    ['web', 'WEB202', 'Lập trình Web'],
    ['self', 'SELF01', 'Kỹ năng tự học'],
    [undefined, 'PHYS101', 'Vật lý đại cương'],
  ] as const) {
    const ch = getSubjectExamChapter(track, code, name);
    assert.ok(ch.items.length >= 3);
    assert.ok(ch.items.some((i) => i.action === 'subtab' && i.targetTab === 'cheatsheet'));
    assert.ok(ch.items.some((i) => i.action === 'subtab' && i.targetTab === 'practice'));
  }
});

test('R47: Every chapter title across all 6 subjects and exam chapters is short and memorable (<= 26 chars)', () => {
  for (const lesson of CURRICULUM_LESSONS) {
    const t = lesson.chapterTitle || '';
    assert.ok(t.length > 0 && t.length <= 26, `Chapter title too long (${t.length}): "${t}" (${lesson.id})`);
  }
  for (const ch of ALL_CORE_EXAM_CHAPTERS) {
    assert.ok(
      ch.chapterTitle.length > 0 && ch.chapterTitle.length <= 26,
      `Exam chapter title too long (${ch.chapterTitle.length}): "${ch.chapterTitle}"`
    );
  }
  const gen = getSubjectExamChapter(undefined, 'PHYS101', 'Vật lý');
  assert.ok(gen.chapterTitle.length <= 26);
});
