import assert from 'node:assert/strict';
import test from 'node:test';

import { CALCULUS_EXAM_PACKS } from '../data/calculusPracticeExamsData';
import { DISCRETE_EXAM_PACKS } from '../data/discretePracticeExamsData';
import { CPP_CURATED_EXAM_SETS } from '../data/cppExamSetsData';
import { CPP_ARENA_PROBLEMS } from '../data/cppPracticeArenaData';
import { CPP_SEMESTER_BRIDGE_PROBLEMS } from '../data/cppSemesterBridgeData';

test('R39 MATH101: 4 complete K26 exam packs (10 MCQs + 4 Essays each, balanced & accurate)', () => {
  assert.equal(CALCULUS_EXAM_PACKS.length, 4);
  const seenExamIds = new Set<string>();
  const seenMcqIds = new Set<string>();
  const seenEssayIds = new Set<string>();

  for (const pack of CALCULUS_EXAM_PACKS) {
    assert.ok(!seenExamIds.has(pack.id), `Duplicate exam id ${pack.id}`);
    seenExamIds.add(pack.id);
    assert.equal(pack.durationMinutes, 75);
    assert.equal(pack.mcqs.length, 10, `${pack.code} must have 10 MCQs`);
    assert.equal(pack.essays.length, 4, `${pack.code} must have 4 essays`);
    assert.equal(pack.mcqPointsTotal + pack.essayPointsTotal, 10, `${pack.code} must total 10 pts`);

    const essaySum = pack.essays.reduce((s, e) => s + e.maxPoints, 0);
    assert.ok(Math.abs(essaySum - pack.essayPointsTotal) < 1e-9, `${pack.code} essay points mismatch`);

    for (const q of pack.mcqs) {
      assert.ok(!seenMcqIds.has(q.id), `Duplicate MCQ id ${q.id}`);
      seenMcqIds.add(q.id);
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4, `${q.id} options must be distinct`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
      assert.ok(!/\\tan\s*3a\s*=|\\cot\s*3a\s*=/i.test(q.prompt + q.explanation), `${q.id} violates C01 rule`);
      if (pack.id !== 'k26-001') {
        assert.ok(!q.pendingVerification, `${q.id} in new exam must be fully verified`);
      }
    }

    for (const e of pack.essays) {
      assert.ok(!seenEssayIds.has(e.id), `Duplicate essay id ${e.id}`);
      seenEssayIds.add(e.id);
      assert.equal(e.hints.length, 5);
      const rSum = e.rubric.reduce((s, r) => s + r.points, 0);
      assert.ok(Math.abs(rSum - e.maxPoints) < 1e-9, `${e.id} rubric sum ${rSum} != ${e.maxPoints}`);
    }
  }
});

test('R39 MATH201: 4 complete K26 exam packs (90m · 4 questions · exact 10.00 pts each)', () => {
  assert.equal(DISCRETE_EXAM_PACKS.length, 4);
  for (const pack of DISCRETE_EXAM_PACKS) {
    assert.equal(pack.minutes, 90);
    const total = pack.parts.reduce((s, p) => s + p.maxPoints, 0);
    assert.ok(Math.abs(total - 10) < 1e-9, `${pack.code} total ${total} != 10`);

    for (const part of pack.parts) {
      const rSum = part.rubric.reduce((s, r) => s + r.points, 0);
      assert.ok(Math.abs(rSum - part.maxPoints) < 1e-9, `${pack.code} ${part.id} rubric ${rSum} != ${part.maxPoints}`);
      assert.ok(part.stepByStepSolution.length > 10);
      assert.ok(part.answerSummary.length > 2);
    }

    if (pack.id !== 'trr-k26-01') {
      assert.equal(pack.parts.length, 14, `${pack.code} should have 14 sub-parts`);
      const q41 = pack.parts.find((p) => p.id === '4.1');
      assert.ok(q41?.context?.includes('ưu tiên đỉnh kề'), `${pack.code} 4.1 must state tie-breaking rule`);
    }
  }
});

test('R39 CS101: 4 curated Array-focused C++17 exam sets (13 problems, 10.0 pts each, disjoint IDs)', () => {
  assert.equal(CPP_CURATED_EXAM_SETS.length, 4);
  const existingIds = new Set([
    ...CPP_ARENA_PROBLEMS.map((p) => p.id),
    ...CPP_SEMESTER_BRIDGE_PROBLEMS.map((p) => p.id),
  ]);
  const examProbIds = new Set<string>();
  let totalTests = 0;

  for (const set of CPP_CURATED_EXAM_SETS) {
    const pts = set.problems.reduce((s, p) => s + p.points, 0);
    assert.equal(pts, 10, `${set.code} total ${pts} != 10`);
    assert.equal(set.totalPoints, 10);
    assert.doesNotMatch(set.focusSummary, /[`$]|\*\*/, `${set.code} focusSummary has raw markdown`);

    for (const p of set.problems) {
      assert.ok(!existingIds.has(p.id), `${p.id} collides with existing Arena/Bridge ID`);
      assert.ok(!examProbIds.has(p.id), `Duplicate exam problem id ${p.id}`);
      examProbIds.add(p.id);
      assert.ok(p.testCases.length >= 4, `${p.id} needs >= 4 test cases`);
      totalTests += p.testCases.length;
      const rSum = p.rubric.reduce((s, r) => s + r.points, 0);
      assert.ok(Math.abs(rSum - p.points) < 1e-9, `${p.id} rubric mismatch`);
      assert.doesNotMatch(p.title, /[`$]|\*\*/, `${p.id} title has raw markdown`);
      assert.doesNotMatch(p.pitfall, /[`$]|\*\*/, `${p.id} pitfall has raw markdown`);
    }
  }

  assert.equal(examProbIds.size, 13);
  assert.ok(totalTests >= 55, `Expected >= 55 C++ exam tests, got ${totalTests}`);
});
