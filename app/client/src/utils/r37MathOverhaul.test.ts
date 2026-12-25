import assert from 'node:assert/strict';
import test from 'node:test';

import { CALCULUS_CURRICULUM_LESSONS } from '../data/calculusCurriculumData';
import { DISCRETE_CURRICULUM_LESSONS } from '../data/discreteCurriculumData';
import {
  DISCRETE_CASIO_FX880_GUIDES,
  DISCRETE_CUSTOM_7Q_TEMPLATE,
  TRR_K26_MAU01_PARTS,
} from '../data/discreteStudioData';
import {
  CALCULUS_LESSON_GRAPH,
  CALCULUS_LESSON_ORDER,
  CALCULUS_SPINE_MILESTONES,
  DISCRETE_LESSON_GRAPH,
  DISCRETE_LESSON_ORDER,
  DISCRETE_SPINE_MILESTONES,
  MathLessonLinkMeta,
} from '../data/mathLessonGraphData';

function assertGraphIntegrity(
  label: string,
  order: readonly string[],
  graph: Record<string, MathLessonLinkMeta>,
  validStages: Set<string>
) {
  assert.equal(Object.keys(graph).length, order.length, `${label}: graph count mismatch`);
  assert.deepEqual(graph[order[0]].prerequisites, [], `${label}: first must have no prereqs`);
  assert.deepEqual(graph[order[order.length - 1]].unlocks, [], `${label}: last must have no unlocks`);

  for (let i = 0; i < order.length; i++) {
    const id = order[i];
    const meta = graph[id];
    assert.ok(meta, `${label}: missing ${id}`);
    assert.equal(meta.lessonId, id);
    assert.equal(validStages.has(meta.stage), true, `${label}: invalid stage on ${id}`);
    if (i > 0) assert.equal(meta.prerequisites[0]?.id, order[i - 1], `${label}: primary prereq mismatch on ${id}`);
    if (i < order.length - 1) assert.equal(meta.unlocks[0]?.id, order[i + 1], `${label}: primary unlock mismatch on ${id}`);

    const plainTexts = [
      meta.shortLabel,
      meta.examFocus,
      meta.carryForwardTip,
      meta.commonLinkPitfall,
      ...meta.prerequisites.map((e) => e.reason),
      ...meta.unlocks.map((e) => e.reason),
    ];
    for (const txt of plainTexts) {
      assert.doesNotMatch(txt, /[`$]|\*\*/, `${label}: raw markdown/LaTeX on ${id}: ${txt}`);
    }

    for (const pre of meta.prerequisites) {
      assert.ok(graph[pre.id], `${label}: unknown prereq ${pre.id}`);
      assert.notEqual(pre.id, id);
      assert.equal(graph[pre.id].unlocks.some((u) => u.id === id), true, `${label}: asymmetric ${pre.id}->${id}`);
    }
    for (const unl of meta.unlocks) {
      assert.ok(graph[unl.id], `${label}: unknown unlock ${unl.id}`);
      assert.notEqual(unl.id, id);
      assert.equal(graph[unl.id].prerequisites.some((p) => p.id === id), true, `${label}: asymmetric ${id}->${unl.id}`);
    }
    for (const rel of meta.relatedIds) {
      assert.ok(graph[rel], `${label}: unknown related ${rel}`);
      assert.notEqual(rel, id);
    }
  }

  // Strict DAG cycle check
  const color = new Map<string, 0 | 1 | 2>();
  const dfs = (id: string) => {
    const c = color.get(id) ?? 0;
    assert.notEqual(c, 1, `${label}: cycle detected at ${id}`);
    if (c === 2) return;
    color.set(id, 1);
    for (const pre of graph[id].prerequisites) dfs(pre.id);
    color.set(id, 2);
  };
  for (const id of order) dfs(id);
}

test('R37 MATH101: all 17 lessons have >=2 worked examples, bridges, and intact 17-node graph', () => {
  assert.equal(CALCULUS_CURRICULUM_LESSONS.length, 17);
  const sorted = [...CALCULUS_CURRICULUM_LESSONS].sort((a, b) => a.order - b.order);
  assert.deepEqual(sorted.map((l) => l.id), [...CALCULUS_LESSON_ORDER]);

  for (const l of sorted) {
    assert.ok((l.workedExamples?.length ?? 0) >= 2, `${l.id} must have >= 2 workedExamples`);
    assert.ok((l.commonPitfalls?.length ?? 0) >= 3, `${l.id} must have >= 3 commonPitfalls`);
    assert.ok(l.theoryMarkdown.includes('Mạch kiến thức'), `${l.id} missing Mạch kiến thức bridge`);
  }

  assertGraphIntegrity(
    'MATH101',
    CALCULUS_LESSON_ORDER,
    CALCULUS_LESSON_GRAPH,
    new Set(CALCULUS_SPINE_MILESTONES.map((m) => m.stage))
  );
});

test('R37 MATH201: 4 full chapters (12 lessons incl. Probability), >=2 examples each, K26 exam & 12-node graph', () => {
  assert.equal(DISCRETE_CURRICULUM_LESSONS.length, 12);
  const sorted = [...DISCRETE_CURRICULUM_LESSONS].sort((a, b) => a.order - b.order);
  assert.deepEqual(sorted.map((l) => l.id), [...DISCRETE_LESSON_ORDER]);
  assert.deepEqual(
    sorted.map((l) => l.order),
    Array.from({ length: 12 }, (_, i) => i + 1)
  );

  const chapterIds = new Set(sorted.map((l) => l.chapterId));
  assert.deepEqual(
    [...chapterIds],
    ['disc-c01', 'disc-c02', 'disc-c03-prob', 'disc-c03']
  );

  for (const l of sorted) {
    assert.ok((l.workedExamples?.length ?? 0) >= 2, `${l.id} must have >= 2 workedExamples`);
    assert.ok(Boolean(l.comparisonTable), `${l.id} must have comparisonTable`);
    assert.ok((l.commonPitfalls?.length ?? 0) >= 3, `${l.id} must have >= 3 commonPitfalls`);
    assert.ok(l.theoryMarkdown.includes('Mạch kiến thức'), `${l.id} missing Mạch kiến thức bridge`);
  }

  assertGraphIntegrity(
    'MATH201',
    DISCRETE_LESSON_ORDER,
    DISCRETE_LESSON_GRAPH,
    new Set(DISCRETE_SPINE_MILESTONES.map((m) => m.stage))
  );

  // K26-Mau01 exam totals exactly 10.00 points across 4 questions, Casio & 7-question template intact
  const totalPts = TRR_K26_MAU01_PARTS.reduce((s, p) => s + p.maxPoints, 0);
  assert.ok(Math.abs(totalPts - 10) < 1e-9, `Expected K26 total = 10, got ${totalPts}`);
  assert.ok(DISCRETE_CASIO_FX880_GUIDES.length >= 4);
  assert.equal(DISCRETE_CUSTOM_7Q_TEMPLATE.length, 7);

  // Math spot-check for K26 Question 3 (Total Probability + Bayes + Discrete RV)
  const pL = 0.6 * 0.02 + 0.4 * 0.03;
  assert.ok(Math.abs(pL - 0.024) < 1e-12);
  assert.ok(Math.abs((0.4 * 0.03) / pL - 0.5) < 1e-12);
  const ex = 0 * 0.3 + 1 * 0.6 + 2 * 0.1;
  const ex2 = 0 * 0.3 + 1 * 0.6 + 4 * 0.1;
  const vx = ex2 - ex * ex;
  assert.ok(Math.abs(ex - 0.8) < 1e-12);
  assert.ok(Math.abs(vx - 0.36) < 1e-12);
  assert.ok(Math.abs(Math.sqrt(vx) - 0.6) < 1e-12);
});
