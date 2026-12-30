import assert from 'node:assert/strict';
import test from 'node:test';
import { DISCRETE_CURRICULUM_LESSONS } from '../data/discreteCurriculumData';

test('R49: Discrete Math preserves 12 lessons while doubling depth, examples, mindmaps, and exercises', () => {
  assert.equal(DISCRETE_CURRICULUM_LESSONS.length, 12);

  const totalTheoryChars = DISCRETE_CURRICULUM_LESSONS.reduce(
    (sum, l) => sum + l.theoryMarkdown.length,
    0
  );
  const avgTheoryChars = Math.round(totalTheoryChars / DISCRETE_CURRICULUM_LESSONS.length);
  assert.ok(
    avgTheoryChars >= 2700,
    `Expected average Discrete theory >= 2700 chars, got ${avgTheoryChars}`
  );

  const answerCounts = [0, 0, 0, 0];
  let totalExercises = 0;
  let totalWorked = 0;

  for (const lesson of DISCRETE_CURRICULUM_LESSONS) {
    assert.ok(
      (lesson.mindmapNodes?.length || 0) >= 4,
      `Lesson ${lesson.id} must have >= 4 mindmap branches`
    );
    assert.ok(
      (lesson.workedExamples?.length || 0) >= 3,
      `Lesson ${lesson.id} must have >= 3 worked examples`
    );
    assert.ok(
      lesson.exercises.length >= 8,
      `Lesson ${lesson.id} must have >= 8 exercises, got ${lesson.exercises.length}`
    );
    totalExercises += lesson.exercises.length;
    totalWorked += lesson.workedExamples?.length || 0;

    for (const ex of lesson.exercises) {
      assert.ok(ex.mcqExercise, `Exercise ${ex.id} must include mcqExercise`);
      assert.equal(ex.mcqExercise.options.length, 4);
      answerCounts[ex.mcqExercise.correctIndex] += 1;
    }
  }

  assert.equal(totalWorked, 36);
  assert.equal(totalExercises, 96);
  assert.deepEqual(answerCounts, [24, 24, 24, 24]);
});
