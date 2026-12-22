import assert from 'node:assert/strict';
import test from 'node:test';
import { CALCULUS_CURRICULUM_LESSONS } from '../data/calculusCurriculumData';

test('R27: Toán Cao Cấp covers all 6 chapters C01–C06 with exact agreed hard rules', () => {
  assert.equal(CALCULUS_CURRICULUM_LESSONS.length, 17);
  const chapters = new Set(CALCULUS_CURRICULUM_LESSONS.map((l) => l.chapterId));
  assert.deepEqual(
    [...chapters].sort(),
    ['calc-c01', 'calc-c02', 'calc-c03', 'calc-c04', 'calc-c05', 'calc-c06']
  );

  // C01: no tan 3a / cot 3a triple-angle formulas; no standalone 2π / periodicity section
  const c01Text = CALCULUS_CURRICULUM_LESSONS.filter((l) => l.chapterId === 'calc-c01')
    .map((l) => l.theoryMarkdown)
    .join('\n');
  assert.ok(!/\\tan\s*3a\s*=|\\cot\s*3a\s*=/.test(c01Text), 'C01 must NOT define tan 3a / cot 3a');
  assert.ok(c01Text.includes('a + k\\pi'), 'C01 must cover a + kπ');
  assert.ok(c01Text.includes('(-1)^k'), 'C01 must note (-1)^k factor');

  // C03: must NOT place double integral lessons here
  const c03 = CALCULUS_CURRICULUM_LESSONS.filter((l) => l.chapterId === 'calc-c03');
  assert.equal(c03.length, 2);
  for (const l of c03) {
    assert.ok(!l.title.toLowerCase().includes('tích phân kép'), 'C03 must not include double integrals');
    assert.ok(!l.theoryMarkdown.includes('\\iint'), 'C03 must not teach double integrals');
  }

  // C05: editorial footnotes on 9.2.2 & 9.2.3, plus "Giảng viên bổ sung" label on Newton
  const c05 = CALCULUS_CURRICULUM_LESSONS.filter((l) => l.chapterId === 'calc-c05');
  const c05Text = c05.map((l) => l.theoryMarkdown).join('\n');
  assert.ok(c05Text.includes('Ghi chú biên tập'), 'C05 must retain editorial notes for 9.2.2/9.2.3');
  assert.ok(c05Text.includes('Giảng viên bổ sung'), 'C05 Newton cooling must be labeled Giảng viên bổ sung');
  assert.ok(c05Text.includes('đơn liên'), 'C05 9.2.4 must state simply-connected condition');

  // C06: must include 6.9.6 matrix applications
  const c06Text = CALCULUS_CURRICULUM_LESSONS.filter((l) => l.chapterId === 'calc-c06')
    .map((l) => `${l.title}\n${l.theoryMarkdown}`)
    .join('\n');
  assert.ok(c06Text.includes('6.9.6'), 'C06 must include section 6.9.6');

  // Every lesson has 4 balanced MCQ items => 64 total (16 of each index 0,1,2,3)
  const counts = [0, 0, 0, 0];
  for (const l of CALCULUS_CURRICULUM_LESSONS) {
    assert.equal(l.exercises.length, 4, `${l.id} should have 4 MCQ exercises`);
    for (const ex of l.exercises) {
      assert.ok(ex.mcqExercise, `${ex.id} must have mcqExercise`);
      counts[ex.mcqExercise.correctIndex] += 1;
    }
  }
  assert.deepEqual(counts, [17, 17, 17, 17], `Expected perfectly balanced 17/17/17/17 MCQ keys, got ${counts}`);
});

test('R27: Mathematical spot-check of core sample problems (Mục 5 & T05 & T06)', () => {
  // Sample 1: y' + 2y = 4, y(0) = 1 => y(x) = 2 - e^(-2x)
  const y = (x: number) => 2 - Math.exp(-2 * x);
  const dy = (x: number) => 2 * Math.exp(-2 * x);
  assert.ok(Math.abs(y(0) - 1) < 1e-12);
  for (const x of [0, 0.5, 1.2, 3.0]) {
    assert.ok(Math.abs(dy(x) + 2 * y(x) - 4) < 1e-12);
  }

  // Sample 2: Newton Cooling T' = -k(T-25), T(0)=90, T(10)=65 => k=ln(13/8)/10, T(20)=645/13
  const k = Math.log(13 / 8) / 10;
  const T = (t: number) => 25 + 65 * Math.exp(-k * t);
  assert.ok(Math.abs(T(0) - 90) < 1e-12);
  assert.ok(Math.abs(T(10) - 65) < 1e-12);
  assert.ok(Math.abs(T(20) - 645 / 13) < 1e-10);
  assert.ok(Math.abs(25 + 1600 / 65 - (25 + 320 / 13)) < 1e-12);
  assert.ok(Math.abs(T(20) - 49.61538461538461) < 1e-6);

  // T05: Double integral of (x^2 + y^2) over [0,1]^2 equals 2/3
  const n = 200;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const x = (i + 0.5) / n;
      const yv = (j + 0.5) / n;
      sum += x * x + yv * yv;
    }
  }
  assert.ok(Math.abs(sum / (n * n) - 2 / 3) < 1e-4);

  // T06: det([[1,2],[2,4]]) = 0
  assert.equal(1 * 4 - 2 * 2, 0);

  // C04 polar example: ∬_{x^2+y^2<=2x} sqrt(x^2+y^2) dA = 32/9
  const nr = 300;
  const nt = 300;
  let polarSum = 0;
  const dTheta = Math.PI / nt;
  for (let i = 0; i < nt; i++) {
    const theta = -Math.PI / 2 + (i + 0.5) * dTheta;
    const rMax = 2 * Math.cos(theta);
    const dr = rMax / nr;
    for (let j = 0; j < nr; j++) {
      const r = (j + 0.5) * dr;
      polarSum += r * r * dr * dTheta;
    }
  }
  assert.ok(Math.abs(polarSum - 32 / 9) < 1e-3, `Expected ~32/9, got ${polarSum}`);

  // C06 6.9.6: [[10,5],[8,12]] * [150,250]^T = [2750, 4200]^T
  assert.equal(10 * 150 + 5 * 250, 2750);
  assert.equal(8 * 150 + 12 * 250, 4200);
});
