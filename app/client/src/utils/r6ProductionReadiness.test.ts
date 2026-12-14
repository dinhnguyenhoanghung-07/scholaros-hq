import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CATALOG_ARENA_COUNT,
  CATALOG_ARENA_PROBLEM_IDS,
  CATALOG_LESSON_COUNT,
  CATALOG_LESSON_SUMMARIES,
} from '../data/catalogIndex.generated';
import { CURRICULUM_LESSONS } from '../data/curriculumData';
import { CPP_ARENA_PROBLEMS } from '../data/cppPracticeArenaData';
import {
  AUTO_CYCLE_PRESETS,
  type PomodoroState,
  getAutoCycleSummaryLabel,
} from './pomodoroCore';
import {
  ACTIVITY_UPDATED_EVENT,
  CPP_ARENA_UPDATED_EVENT,
  LESSON_PROGRESS_UPDATED_EVENT,
  emitLearningProgressSynced,
} from './learningEvents';

test('W38: build-time catalogIndex matches full CURRICULUM_LESSONS & CPP_ARENA_PROBLEMS 1:1', () => {
  assert.equal(CATALOG_LESSON_COUNT, 58);
  assert.equal(CATALOG_LESSON_SUMMARIES.length, CURRICULUM_LESSONS.length);
  for (let i = 0; i < CURRICULUM_LESSONS.length; i += 1) {
    assert.equal(CATALOG_LESSON_SUMMARIES[i].id, CURRICULUM_LESSONS[i].id);
    assert.equal(CATALOG_LESSON_SUMMARIES[i].trackId, CURRICULUM_LESSONS[i].trackId);
    assert.equal(CATALOG_LESSON_SUMMARIES[i].title, CURRICULUM_LESSONS[i].title);
  }

  assert.equal(CATALOG_ARENA_COUNT, 70);
  assert.deepEqual(
    [...CATALOG_ARENA_PROBLEM_IDS],
    CPP_ARENA_PROBLEMS.map((p) => p.id)
  );
});

test('W37: pomodoroCore presets & summary label decouple cleanly without UI imports', () => {
  assert.equal(AUTO_CYCLE_PRESETS.length, 3);
  const sampleState: PomodoroState = {
    phase: 'focus',
    focusMinutes: 25,
    totalPhaseSeconds: 1500,
    secondsLeft: 1200,
    elapsedSeconds: 300,
    isRunning: true,
    cycleCompleted: 1,
    distractionCount: 0,
    domain: 'it',
    sessionNote: '',
    linkedTaskId: null,
    linkedSubjectId: null,
    lastCompleted: null,
    ambientSound: 'none',
    ambientVolume: 0.4,
    autoCycleEnabled: true,
    autoCyclePresetId: '25-5',
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    sessionsPerCycle: 4,
    pendingTransition: null,
  };

  const summary = getAutoCycleSummaryLabel(sampleState);
  assert.equal(summary.currentSessionNum, 2);
  assert.equal(summary.sessionsPerCycle, 4);
  assert.ok(summary.compact.includes('#2/4'));
});

test('W37: learningEvents exports canonical event names and emits safely in Node', () => {
  assert.equal(CPP_ARENA_UPDATED_EVENT, 'scholaros:cpp-arena-updated');
  assert.equal(ACTIVITY_UPDATED_EVENT, 'scholaros:activity-updated');
  assert.equal(LESSON_PROGRESS_UPDATED_EVENT, 'scholaros:lesson-progress-updated');
  assert.doesNotThrow(() => emitLearningProgressSynced());
});
