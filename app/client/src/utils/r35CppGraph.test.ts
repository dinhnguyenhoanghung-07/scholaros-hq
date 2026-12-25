import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CPP_LESSON_GRAPH,
  CPP_LESSON_GRAPH_ORDER,
  CPP_SCHOLAR_RANK_MILESTONES,
} from '../data/cppLessonGraphData';
import { CATALOG_LESSON_SUMMARIES } from '../data/catalogIndex.generated';
import { CURRICULUM_LESSONS } from '../data/curriculumData';
import { CPP_ARENA_PROBLEMS } from '../data/cppPracticeArenaData';
import { CPP_SEMESTER_BRIDGE_PROBLEMS } from '../data/cppSemesterBridgeData';

const catalogCppLessons = CATALOG_LESSON_SUMMARIES.filter((l) => l.trackId === 'cpp');
const catalogOrderIds = catalogCppLessons.map((l) => l.id);
const fullCppLessons = CURRICULUM_LESSONS
  .filter((l) => l.trackId === 'cpp')
  .sort((a, b) => a.order - b.order);
const arenaIds = new Set(CPP_ARENA_PROBLEMS.map((p) => p.id));
const bridgeIds = new Set(CPP_SEMESTER_BRIDGE_PROBLEMS.map((p) => p.id));
const validStages = new Set(CPP_SCHOLAR_RANK_MILESTONES.map((m) => m.stage));

test('R36 C++ curriculum has unified order 1..22, clean titles, and rich content across all 22 lessons', () => {
  assert.equal(fullCppLessons.length, 22);
  assert.equal(catalogCppLessons.length, 22);
  assert.deepEqual([...CPP_LESSON_GRAPH_ORDER], catalogOrderIds);
  assert.deepEqual(
    fullCppLessons.map((l) => l.order),
    Array.from({ length: 22 }, (_, i) => i + 1)
  );

  for (const lesson of fullCppLessons) {
    assert.ok(
      lesson.workedExamples && lesson.workedExamples.length >= 2,
      `${lesson.id} must have >= 2 runnable workedExamples`
    );
    assert.ok(
      lesson.commonPitfalls && lesson.commonPitfalls.length >= 3,
      `${lesson.id} must have >= 3 commonPitfalls`
    );
    assert.ok(
      lesson.theoryMarkdown.length >= 1200,
      `${lesson.id} theoryMarkdown too thin (${lesson.theoryMarkdown.length} chars)`
    );
    assert.doesNotMatch(lesson.title, /Bài đệm|Chặng 8b|Chặng 9a|\(V[23]\)/);
    assert.doesNotMatch(lesson.chapterTitle ?? '', /\(V[23]\)/);
  }
});

test('R36 C++ graph keeps symmetric edges, sequential spine and zero cycles', () => {
  const first = CPP_LESSON_GRAPH_ORDER[0];
  const last = CPP_LESSON_GRAPH_ORDER[CPP_LESSON_GRAPH_ORDER.length - 1];
  assert.deepEqual(CPP_LESSON_GRAPH[first].prerequisites, []);
  assert.deepEqual(CPP_LESSON_GRAPH[last].unlocks, []);

  for (let i = 0; i < CPP_LESSON_GRAPH_ORDER.length; i++) {
    const id = CPP_LESSON_GRAPH_ORDER[i];
    const meta = CPP_LESSON_GRAPH[id];
    assert.equal(meta.lessonId, id);
    assert.equal(validStages.has(meta.spineStep.stage), true, `Invalid stage on ${id}`);
    const plainTexts = [
      meta.spineStep.title,
      meta.spineStep.evolution,
      meta.carryForwardTip,
      meta.commonLinkPitfall,
      ...meta.prerequisites.map((e) => e.reason),
      ...meta.unlocks.map((e) => e.reason),
    ];
    for (const txt of plainTexts) {
      assert.doesNotMatch(txt, /[`$]|\*\*/, `Raw markdown/LaTeX found in plain text on ${id}: ${txt}`);
    }
    if (i > 0) {
      assert.equal(meta.prerequisites[0]?.id, CPP_LESSON_GRAPH_ORDER[i - 1], `Bad primary prereq on ${id}`);
    }
    if (i < CPP_LESSON_GRAPH_ORDER.length - 1) {
      assert.equal(meta.unlocks[0]?.id, CPP_LESSON_GRAPH_ORDER[i + 1], `Bad primary unlock on ${id}`);
    }
    for (const pre of meta.prerequisites) {
      assert.ok(CPP_LESSON_GRAPH[pre.id], `Missing prereq ${pre.id} on ${id}`);
      assert.notEqual(pre.id, id);
      assert.equal(
        CPP_LESSON_GRAPH[pre.id].unlocks.some((u) => u.id === id),
        true,
        `Asymmetric edge ${pre.id} -> ${id}`
      );
    }
    for (const unl of meta.unlocks) {
      assert.ok(CPP_LESSON_GRAPH[unl.id], `Missing unlock ${unl.id} on ${id}`);
      assert.notEqual(unl.id, id);
      assert.equal(
        CPP_LESSON_GRAPH[unl.id].prerequisites.some((p) => p.id === id),
        true,
        `Asymmetric edge ${id} -> ${unl.id}`
      );
    }
    for (const rel of meta.relatedIds) {
      assert.ok(CPP_LESSON_GRAPH[rel], `Missing relatedId ${rel} on ${id}`);
      assert.notEqual(rel, id);
    }
  }

  // Strict DAG check (DFS 3-color)
  const state = new Map<string, 0 | 1 | 2>();
  const visit = (id: string) => {
    const s = state.get(id) ?? 0;
    assert.notEqual(s, 1, `Cycle detected at ${id}`);
    if (s === 2) return;
    state.set(id, 1);
    for (const pre of CPP_LESSON_GRAPH[id].prerequisites) {
      visit(pre.id);
    }
    state.set(id, 2);
  };
  for (const id of CPP_LESSON_GRAPH_ORDER) {
    visit(id);
  }
});

test('R36 C++ graph links only level-appropriate problems (no loop Bridge N01-N20 in ch0/ch1) and covers all 22 Bridge problems', () => {
  assert.equal(CPP_ARENA_PROBLEMS.length, 70);
  assert.equal(CPP_SEMESTER_BRIDGE_PROBLEMS.length, 22);

  const usedBridge = new Set<string>();
  const usedArena = new Set<string>();

  for (const id of CPP_LESSON_GRAPH_ORDER) {
    const meta = CPP_LESSON_GRAPH[id];
    if (meta.spineStep.stage === 'ch0' || meta.spineStep.stage === 'ch1') {
      assert.deepEqual(
        meta.bridgeProblemIds,
        [],
        `${id} (${meta.spineStep.stage}) must not link loop Bridge problems before loops are taught`
      );
    }
    assert.ok(meta.arenaProblemIds.length >= 1, `No arenaProblemIds on ${id}`);
    for (const aId of meta.arenaProblemIds) {
      assert.equal(arenaIds.has(aId), true, `Unknown Arena ID ${aId} on ${id}`);
      usedArena.add(aId);
    }
    for (const bId of meta.bridgeProblemIds) {
      assert.equal(bridgeIds.has(bId), true, `Unknown Bridge ID ${bId} on ${id}`);
      usedBridge.add(bId);
    }
  }
  assert.equal(usedBridge.size, 22, `Expected 22/22 Bridge problems covered, got ${usedBridge.size}`);
  assert.ok(usedArena.size >= 30, `Expected >=30 unique Arena IDs, got ${usedArena.size}`);
});
