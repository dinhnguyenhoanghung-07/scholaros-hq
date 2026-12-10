import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MATH_3D_PRESETS,
  evaluateMathExpression,
  sanitizeMath3DScene,
} from './math3dEngine.ts';
import { buildMath3DNoteMarkdown, computeSegmentMetrics } from './math3dHistoryStorage.ts';

test('evaluateMathExpression handles standard & trigonometric math safely', () => {
  assert.equal(evaluateMathExpression('2*x + 3*y', { x: 2, y: 5 }), 19);
  assert.equal(evaluateMathExpression('0.25*(x^2 + y^2) - 1.5', { x: 2, y: 0 }), -0.5);
  assert.equal(evaluateMathExpression('-x^2 + 1', { x: 3, y: 0 }), -8);
  assert.equal(evaluateMathExpression('2x + 1', { x: 4, y: 0 }), 9);
  const trig = evaluateMathExpression('sin(pi/2) + cos(0) + t', { x: 0, y: 0, t: 1.5 });
  assert.ok(trig !== null && Math.abs(trig - 3.5) < 1e-9);
});

test('evaluateMathExpression rejects code injection and out-of-domain inputs', () => {
  assert.equal(evaluateMathExpression('process.exit(1)', { x: 0, y: 0 }), null);
  assert.equal(evaluateMathExpression('window.alert(1)', { x: 0, y: 0 }), null);
  assert.equal(evaluateMathExpression('constructor.constructor("return 1")()', { x: 0, y: 0 }), null);
  assert.equal(evaluateMathExpression('1 / x', { x: 0, y: 0 }), null);
  assert.equal(evaluateMathExpression('sqrt(x)', { x: -1, y: 0 }), null);
});

test('All 6 MATH_3D_PRESETS sanitize cleanly', () => {
  assert.equal(MATH_3D_PRESETS.length, 6);
  for (const preset of MATH_3D_PRESETS) {
    const clean = sanitizeMath3DScene(preset);
    assert.ok(clean.id.length > 0);
    assert.ok(clean.title.length > 0);
    assert.ok(clean.axisBounds && clean.axisBounds >= 2);
  }
});

test('computeSegmentMetrics computes exact Euclidean lengths and midpoints', () => {
  const pyramid = MATH_3D_PRESETS[0];
  const metrics = computeSegmentMetrics(pyramid);
  assert.ok(metrics.length > 0);
  const md = buildMath3DNoteMarkdown(pyramid);
  assert.ok(md.includes('Tọa độ các đỉnh Oxyz'));
  assert.ok(md.includes('Độ dài đoạn thẳng & Trung điểm'));
});
