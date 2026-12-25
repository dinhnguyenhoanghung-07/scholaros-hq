import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CALCULUS_FORMULA_CARDS,
  K26_001_MCQS,
  searchFormulaCards,
} from '../data/calculusStudioData';
import { DISCRETE_CURRICULUM_LESSONS } from '../data/discreteCurriculumData';
import { CPP_TRACE_SAMPLES } from '../data/cppV3FoundationData';
import { CPP_SEMESTER_BRIDGE_PROBLEMS } from '../data/cppSemesterBridgeData';
import { computeSubjectGoalSnapshot } from './subjectGoalProgress';
import { createSeedSubjects } from './subjectsStorage';
import {
  analyzeEulerHamiltonUndirected,
  analyzeFiniteMapping,
  analyzeMatrix2x2,
  checkInferenceValidity,
  compareLogicFormulas,
  computeCountingBigInt,
  computeDirichletMinItems,
  computeHomogeneous2D,
  evaluateTrigPoint,
  evaluateWeightedDijkstra,
  validateBfsOrder,
  validateDfsOrder,
} from './mathLabEngine';

test('R28 MATH101: 6.8 homogeneous 2D transforms (T15, K26-001 TL2, self-practice)', () => {
  // T15: translate then rotate => (-4, 4); rotate then translate => (1, 3)
  const tr = computeHomogeneous2D({
    x: 1, y: 2, tx: 3, ty: 2, angle: 90, unit: 'DEG', order: 'translate_then_rotate',
  });
  assert.ok(Math.abs(tr.mid.x - 4) < 1e-9 && Math.abs(tr.mid.y - 4) < 1e-9);
  assert.ok(Math.abs(tr.end.x - -4) < 1e-9 && Math.abs(tr.end.y - 4) < 1e-9);
  assert.equal(tr.rotationInvariantOk, true);

  const rt = computeHomogeneous2D({
    x: 1, y: 2, tx: 3, ty: 2, angle: 90, unit: 'DEG', order: 'rotate_then_translate',
  });
  assert.ok(Math.abs(rt.mid.x - -2) < 1e-9 && Math.abs(rt.mid.y - 1) < 1e-9);
  assert.ok(Math.abs(rt.end.x - 1) < 1e-9 && Math.abs(rt.end.y - 3) < 1e-9);

  // K26-001 TL2: M(2,4), v=(2,5), +106 deg => N ≈ (-9.7539, 1.3643), |OM'|^2 = |ON|^2 = 97
  const k26 = computeHomogeneous2D({
    x: 2, y: 4, tx: 2, ty: 5, angle: 106, unit: 'DEG', order: 'translate_then_rotate',
  });
  assert.ok(Math.abs(k26.end.x - -9.7539) < 1e-3, `Expected -9.7539, got ${k26.end.x}`);
  assert.ok(Math.abs(k26.end.y - 1.3643) < 1e-3, `Expected 1.3643, got ${k26.end.y}`);
  assert.ok(Math.abs(k26.distSqBeforeRotation - 97) < 1e-9);
  assert.ok(Math.abs(k26.distSqAfterRotation - 97) < 1e-9);

  // Self-practice: M(-2,5), v=(2,-1), clockwise 90 (-90) => N(4, 0)
  const sp = computeHomogeneous2D({
    x: -2, y: 5, tx: 2, ty: -1, angle: -90, unit: 'DEG', order: 'translate_then_rotate',
  });
  assert.ok(Math.abs(sp.mid.x - 0) < 1e-9 && Math.abs(sp.mid.y - 4) < 1e-9);
  assert.ok(Math.abs(sp.end.x - 4) < 1e-9 && Math.abs(sp.end.y - 0) < 1e-9);
});

test('R28 MATH101: K26-001 numeric checks, T03, T04, T06', () => {
  // TN9 pending verification & exact value 6561/8 = 820.125
  const q9 = K26_001_MCQS.find((q) => q.number === 9);
  assert.ok(q9?.pendingVerification === true, 'K26-001 Câu 9 must stay pendingVerification');
  assert.equal(6561 / 8, 820.125);

  // TL1: h = 24 / (cot55 + cot38) ≈ 12.1203
  const cot = (deg: number) => 1 / Math.tan((deg * Math.PI) / 180);
  const h = 24 / (cot(55) + cot(38));
  assert.ok(Math.abs(h - 12.1203) < 1e-3);

  // TL3: f(x,y)=0.18xy-x-y+9 >= 0 on [0,3.9]x[0,4.7], V = 101.2705005
  const a = 3.9;
  const b = 4.7;
  assert.ok(0.18 * a * b - a - b + 9 > 0);
  const V = a * b * (9 - (a + b) / 2 + (0.18 * a * b) / 4);
  assert.ok(Math.abs(V - 101.2705005) < 1e-6);

  // TL4: Newton 24 + 256e^(-kt), T(2)=246 => t(44) ≈ 35.78 min
  const k = Math.log(128 / 111) / 2;
  const t44 = Math.log(64 / 5) / k;
  assert.ok(Math.abs(k - 0.07125) < 1e-4);
  assert.ok(Math.abs(t44 - 35.78) < 0.02);

  // T03 ASCII search without diacritics
  assert.ok(searchFormulaCards(CALCULUS_FORMULA_CARDS, 'cos2a').some((c) => c.id === 'fm-c01-double'));
  assert.ok(searchFormulaCards(CALCULUS_FORMULA_CARDS, 'cong thuc nhan doi').some((c) => c.id === 'fm-c01-double'));
  assert.ok(!CALCULUS_FORMULA_CARDS.some((c) => /tan\s*3a|cot\s*3a/i.test(c.latex)));

  // T04: 90° => π/2, sin=1, tan=null (KXĐ)
  const trig = evaluateTrigPoint(90, 'DEG');
  assert.equal(trig.sin, 1);
  assert.equal(trig.cos, 0);
  assert.equal(trig.tan, null);

  // T06: [[1,2],[2,4]] => det=0, rank=1, invertible=false
  const mat = analyzeMatrix2x2([[1, 2], [2, 4]]);
  assert.equal(mat.det, 0);
  assert.equal(mat.rank, 1);
  assert.equal(mat.invertible, false);
});

test('R28 MATH201: Discrete curriculum balance & RR03–RR10 strict validators', () => {
  assert.equal(DISCRETE_CURRICULUM_LESSONS.length, 12);
  const selfStudy = DISCRETE_CURRICULUM_LESSONS.filter((l) => l.isSelfStudy).map((l) => l.id);
  assert.deepEqual(selfStudy, ['disc-05-sets-mappings-self', 'disc-07-lexicographic-gen-self']);

  const keyCounts = [0, 0, 0, 0];
  for (const l of DISCRETE_CURRICULUM_LESSONS) {
    assert.equal(l.exercises.length, 4);
    for (const ex of l.exercises) {
      assert.ok(ex.mcqExercise);
      keyCounts[ex.mcqExercise.correctIndex] += 1;
    }
  }
  assert.deepEqual(keyCounts, [12, 12, 12, 12]);

  // RR03 equivalence & converse counterexample
  assert.equal(compareLogicFormulas('p -> q', '!p | q').equivalent, true);
  assert.equal(compareLogicFormulas('p -> q', 'q -> p').equivalent, false);

  // RR04 affirming the consequent fallacy counterexample p=0, q=1
  const fallacy = checkInferenceValidity(['p -> q', 'q'], 'p');
  assert.equal(fallacy.valid, false);
  assert.equal(fallacy.counterexample?.p, false);
  assert.equal(fallacy.counterexample?.q, true);
  assert.equal(checkInferenceValidity(['p -> q', '!q'], '!p').valid, true);

  // RR05 non-function check
  assert.equal(analyzeFiniteMapping(['1', '2'], ['a', 'b'], [['1', 'a'], ['1', 'b'], ['2', 'a']]).isFunction, false);

  // RR06 counting BigInt
  assert.equal(computeCountingBigInt(5, 2, false, false), 10n);
  assert.equal(computeCountingBigInt(5, 2, true, false), 20n);

  // RR07 Dirichlet
  assert.equal(computeDirichletMinItems(12, 5), 49);

  // RR08 STRICT BFS vs DFS separation (Gemini Pro P0 fix!)
  const nodes = ['A', 'B', 'C', 'D'];
  const edges: Array<[string, string]> = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D']];
  assert.equal(validateBfsOrder(nodes, edges, 'A', ['A', 'B', 'C', 'D']).valid, true);
  assert.equal(validateBfsOrder(nodes, edges, 'A', ['A', 'C', 'B', 'D']).valid, true);
  assert.equal(validateBfsOrder(nodes, edges, 'A', ['A', 'B', 'D', 'C']).valid, false);
  assert.equal(validateDfsOrder(nodes, edges, 'A', ['A', 'B', 'D', 'C']).valid, true);
  assert.equal(validateDfsOrder(nodes, edges, 'A', ['A', 'C', 'D', 'B']).valid, true);
  assert.equal(validateDfsOrder(nodes, edges, 'A', ['A', 'B', 'C', 'D']).valid, false);

  // RR09 Dijkstra equal optimal paths + negative edge warning
  const dOk = evaluateWeightedDijkstra(
    nodes,
    [{ u: 'A', v: 'B', w: 1 }, { u: 'A', v: 'C', w: 1 }, { u: 'B', v: 'D', w: 2 }, { u: 'C', v: 'D', w: 2 }],
    'A',
    'D'
  );
  assert.equal(dOk.hasNegativeEdge, false);
  assert.equal(dOk.optimalCost, 3);
  assert.equal(dOk.optimalPaths.length, 2);
  const dNeg = evaluateWeightedDijkstra(
    nodes,
    [{ u: 'A', v: 'B', w: 1 }, { u: 'B', v: 'D', w: -2 }],
    'A',
    'D'
  );
  assert.equal(dNeg.hasNegativeEdge, true);

  // RR10 Bowtie graph: Euler circuit YES, Hamilton cycle NO, Hamilton path YES!
  const bowtie = analyzeEulerHamiltonUndirected(
    ['U1', 'U2', 'C', 'V1', 'V2'],
    [['U1', 'U2'], ['U2', 'C'], ['C', 'U1'], ['C', 'V1'], ['V1', 'V2'], ['V2', 'C']]
  );
  assert.equal(bowtie.hasEulerCircuit, true);
  assert.equal(bowtie.hasHamiltonCycle, false);
  assert.equal(bowtie.hasHamiltonPath, true);
});

test('R28 CS101: 5 new trace tables and 22 bridge problems (N01–N20 + P01/P02)', () => {
  for (const id of ['cpp-5', 'cpp-6', 'cpp-7', 'cpp-8', 'cpp-9']) {
    assert.ok(CPP_TRACE_SAMPLES[id], `Missing trace sample for ${id}`);
    assert.ok(CPP_TRACE_SAMPLES[id].steps.length >= 3);
  }
  assert.ok(CPP_TRACE_SAMPLES['cpp-9'].codeLines.some((l) => l.includes('numeric_limits')));
  assert.equal(CPP_SEMESTER_BRIDGE_PROBLEMS.length, 22);
  assert.ok(CPP_SEMESTER_BRIDGE_PROBLEMS.some((p) => p.id === 'cpp-p01'));
  assert.ok(CPP_SEMESTER_BRIDGE_PROBLEMS.some((p) => p.id === 'cpp-p02'));
});

test('R28 MATH201 RR02: self-study lessons (3.1-3.2, 3.3.5) do not inflate required progress', () => {
  const math201 = createSeedSubjects().find((s) => s.code === 'MATH201');
  assert.ok(math201, 'MATH201 seed subject must exist');
  const snap = computeSubjectGoalSnapshot(math201, {
    completedCurriculumIds: ['disc-05-sets-mappings-self', 'disc-07-lexicographic-gen-self'],
    lessonProgressMap: {},
    importedLessons: [],
    cppSolvedIds: [],
  });
  assert.equal(snap.overallPercent, 0);
  assert.equal(snap.completedLessonsCount, 0);
  assert.equal(snap.totalLessonsCount, 10);
  assert.ok(
    snap.currentStatusLabel.includes('Tự học: 2/2'),
    `Expected Tự học: 2/2 in status label, got: ${snap.currentStatusLabel}`
  );
});
