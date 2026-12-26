import test from 'node:test';
import assert from 'node:assert/strict';
import type { ChatThread, Math3DSceneSpec } from '../types';
import { createNewChatThread, mergeChatThreadsWithDurable } from './chatStorage';
import { sanitizeMath3DScene } from './math3dEngine';
import { buildMath3DNoteMarkdown, computeSegmentMetrics } from './math3dHistoryStorage';

test('R40: mergeChatThreadsWithDurable preserves explicit new empty thread while pruning stale durable starter', () => {
  const existingReal: ChatThread = {
    id: 'thr_real_1',
    title: 'Kể 5 thuật toán sắp xếp phổ biến trong C++',
    domain: 'it',
    createdAt: '2026-12-26T10:00:00.000Z',
    updatedAt: '2026-12-26T10:05:00.000Z',
    messages: [
      {
        id: 'm1',
        role: 'user',
        content: 'Kể 5 thuật toán sắp xếp phổ biến trong C++',
        timestamp: '10:00',
        createdAt: '2026-12-26T10:00:00.000Z',
      },
    ],
  };

  const staleDurableStarter: ChatThread = {
    id: 'thr_stale_starter',
    title: 'Cuộc trò chuyện mới ✨',
    domain: 'general',
    createdAt: '2026-12-26T09:00:00.000Z',
    updatedAt: '2026-12-26T09:00:00.000Z',
    messages: [],
  };

  const freshlyCreated = createNewChatThread('it');
  const emptyTombstones = { deletedThreads: {}, resetAllBeforeMs: 0, generationKey: 'test_gen' };

  const merged = mergeChatThreadsWithDurable(
    [existingReal, staleDurableStarter],
    [freshlyCreated, existingReal],
    emptyTombstones
  );

  assert.equal(
    merged.some((t) => t.id === freshlyCreated.id),
    true,
    'User-created empty thread in incoming state must be preserved'
  );
  assert.equal(
    merged.some((t) => t.id === existingReal.id),
    true,
    'Existing non-empty thread must be preserved'
  );
  assert.equal(
    merged.some((t) => t.id === staleDurableStarter.id),
    false,
    'Stale empty starter from durable storage not present in incoming should still be pruned'
  );
});

test('R40: sanitizeMath3DScene and math3dHistoryStorage handle malformed scenes without points iterable crash', () => {
  const malformed = {
    id: 'broken_scene_1',
    title: 'Legacy scene without points array',
    points: undefined,
    segments: null,
    faces: 'invalid',
  } as unknown as Math3DSceneSpec;

  const clean = sanitizeMath3DScene(malformed);
  assert.ok(Array.isArray(clean.points));
  assert.ok(Array.isArray(clean.segments));
  assert.ok(Array.isArray(clean.faces));

  const metrics = computeSegmentMetrics(malformed);
  assert.ok(Array.isArray(metrics));
  assert.equal(metrics.length, 0);

  const md = buildMath3DNoteMarkdown(malformed);
  assert.ok(md.includes('Legacy scene without points array'));
});
