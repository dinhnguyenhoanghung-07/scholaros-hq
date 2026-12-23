import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CPP_LESSON_GRAPH,
  CPP_LESSON_GRAPH_ORDER,
  CPP_SCHOLAR_RANK_MILESTONES,
} from '../data/cppLessonGraphData';
import { CATALOG_LESSON_SUMMARIES } from '../data/catalogIndex.generated';
import { CPP_ARENA_PROBLEMS } from '../data/cppPracticeArenaData';
import { CPP_SEMESTER_BRIDGE_PROBLEMS } from '../data/cppSemesterBridgeData';

const catalogCppLessons = CATALOG_LESSON_SUMMARIES.filter((l) => l.trackId === 'cpp');
const catalogOrderIds = catalogCppLessons.map((l) => l.id);
const arenaIds = new Set(CPP_ARENA_PROBLEMS.map((p) => p.id));
const bridgeIds = new Set(CPP_SEMESTER_BRIDGE_PROBLEMS.map((p) => p.id));
const validStages = new Set(CPP_SCHOLAR_RANK_MILESTONES.map((m) => m.stage));

test('R35 C++ ScholarRank graph covers all 22 C++ lessons in exact catalog order', () => {
  assert.equal(catalogCppLessons.length, 22);
  assert.equal(CPP_LESSON_GRAPH_ORDER.length, 22);
  assert.equal(Object.keys(CPP_LESSON_GRAPH).length, 22);
  assert.deepEqual([...CPP_LESSON_GRAPH_ORDER], catalogOrderIds);
  for (const [key, entry] of Object.entries(CPP_LESSON_GRAPH)) {
    assert.equal(entry.lessonId, key);
    assert.equal(validStages.has(entry.spineStep.stage), true, `Invalid stage on ${key}`);
  }
});

test('R35 C++ ScholarRank graph keeps symmetric edges, sequential spine and zero cycles', () => {
  const first = CPP_LESSON_GRAPH_ORDER[0];
  const last = CPP_LESSON_GRAPH_ORDER[CPP_LESSON_GRAPH_ORDER.length - 1];
  assert.deepEqual(CPP_LESSON_GRAPH[first].prerequisites, []);
  assert.deepEqual(CPP_LESSON_GRAPH[last].unlocks, []);

  for (let i = 0; i < CPP_LESSON_GRAPH_ORDER.length; i++) {
    const id = CPP_LESSON_GRAPH_ORDER[i];
    const meta = CPP_LESSON_GRAPH[id];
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

test('R35 C++ ScholarRank graph references only real Arena/Bridge IDs and covers all 22 Bridge problems', () => {
  assert.equal(CPP_ARENA_PROBLEMS.length, 70);
  assert.equal(CPP_SEMESTER_BRIDGE_PROBLEMS.length, 22);

  const usedBridge = new Set<string>();
  const usedArena = new Set<string>();

  for (const id of CPP_LESSON_GRAPH_ORDER) {
    const meta = CPP_LESSON_GRAPH[id];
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
  assert.ok(usedArena.size >= 20, `Expected >=20 unique Arena IDs, got ${usedArena.size}`);
});
