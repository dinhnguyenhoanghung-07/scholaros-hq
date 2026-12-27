import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INTERLEAVING_BLOCK_POOL,
  STUDY_METHODS,
  STUDY_METHOD_RHYTHMS,
  generateInterleavingPlan,
} from '../data/studyMethodsData';
import { AUTO_CYCLE_PRESETS } from './pomodoroCore';

test('R45: Study methods catalog has exactly 12 unique methods (5 rhythms, 4 tools, 3 strategies)', () => {
  assert.equal(STUDY_METHODS.length, 12);
  const ids = new Set(STUDY_METHODS.map((m) => m.id));
  assert.equal(ids.size, 12);

  const rhythms = STUDY_METHODS.filter((m) => m.category === 'rhythm');
  const activeTools = STUDY_METHODS.filter((m) => m.category === 'active_tool');
  const strategies = STUDY_METHODS.filter((m) => m.category === 'strategy');

  assert.equal(rhythms.length, 5);
  assert.equal(activeTools.length, 4);
  assert.equal(strategies.length, 3);
  assert.equal(STUDY_METHOD_RHYTHMS.length, 5);

  for (const r of rhythms) {
    assert.ok(r.timerPreset, `Rhythm ${r.id} must define timerPreset`);
    assert.ok(r.timerPreset.focusMinutes > 0);
    assert.ok(r.timerPreset.shortBreakMinutes > 0);
    assert.ok(r.timerPreset.longBreakMinutes > 0);
    assert.ok(r.timerPreset.sessionsPerCycle >= 1);
  }

  for (const m of STUDY_METHODS) {
    assert.ok(m.steps.length >= 3, `Method ${m.id} must have at least 3 concrete steps`);
    assert.ok(m.name.length > 0 && m.tagline.length > 0 && m.bestFor.length > 0);
  }
});

test('R45: AUTO_CYCLE_PRESETS stays strictly at 3 presets for backwards compatibility', () => {
  assert.equal(AUTO_CYCLE_PRESETS.length, 3);
});

test('R45: generateInterleavingPlan always returns 3 distinct domains totaling 45 minutes and rotates order', () => {
  assert.ok(INTERLEAVING_BLOCK_POOL.length >= 6);
  const firstDomains = new Set<string>();

  for (let seed = 0; seed < 12; seed += 1) {
    const plan = generateInterleavingPlan(seed);
    assert.equal(plan.length, 3);

    const domains = new Set(plan.map((b) => b.domain));
    assert.equal(domains.size, 3, `Seed ${seed} must span 3 distinct domains`);
    assert.ok(domains.has('it') && domains.has('exam') && domains.has('language'));

    const totalMinutes = plan.reduce((sum, b) => sum + b.minutes, 0);
    assert.equal(totalMinutes, 45);
    firstDomains.add(plan[0].domain);
  }

  assert.equal(firstDomains.size, 3, 'Rotation should cycle starting domain across seeds');
});
