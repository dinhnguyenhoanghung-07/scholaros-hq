import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isNearBottom,
  shouldPinOnKeyDown,
  shouldUnpinOnKeyDown,
} from '../hooks/useSmartChatScroll';
import { computeViewportCropBox } from './regionCapture';

test('isNearBottom handles bottom threshold, scrolled history, and short content', () => {
  // Short content that does not overflow should always count as pinned at bottom
  assert.equal(isNearBottom({ scrollHeight: 400, scrollTop: 0, clientHeight: 500 }), true);

  // Within default 80px threshold
  assert.equal(isNearBottom({ scrollHeight: 2000, scrollTop: 1450, clientHeight: 500 }), true);
  assert.equal(isNearBottom({ scrollHeight: 2000, scrollTop: 1420, clientHeight: 500 }), true);

  // Scrolled up past default 80px threshold
  assert.equal(isNearBottom({ scrollHeight: 2000, scrollTop: 1419, clientHeight: 500 }), false);
  assert.equal(isNearBottom({ scrollHeight: 2000, scrollTop: 300, clientHeight: 500 }), false);

  // Custom threshold
  assert.equal(
    isNearBottom({ scrollHeight: 2000, scrollTop: 1380, clientHeight: 500 }, 120),
    true
  );
  assert.equal(
    isNearBottom({ scrollHeight: 2000, scrollTop: 1379, clientHeight: 500 }, 120),
    false
  );
});

test('keyboard scroll helpers unpin only on upward navigation and re-pin on End', () => {
  assert.equal(shouldUnpinOnKeyDown('ArrowUp'), true);
  assert.equal(shouldUnpinOnKeyDown('PageUp'), true);
  assert.equal(shouldUnpinOnKeyDown('Home'), true);

  assert.equal(shouldUnpinOnKeyDown('ArrowDown'), false);
  assert.equal(shouldUnpinOnKeyDown('End'), false);
  assert.equal(shouldUnpinOnKeyDown('Enter'), false);
  assert.equal(shouldUnpinOnKeyDown('a'), false);

  assert.equal(shouldPinOnKeyDown('End'), true);
  assert.equal(shouldPinOnKeyDown('Home'), false);
});

test('computeViewportCropBox maps 1x and 2x HiDPI viewport selections accurately', () => {
  const container = { left: 100, top: 60, width: 800, height: 600 };

  // 1x bitmap
  const box1x = computeViewportCropBox(
    { left: 220, top: 140, width: 300, height: 150 },
    container,
    800,
    600
  );
  assert.deepEqual(box1x, { sx: 120, sy: 80, sw: 300, sh: 150 });

  // 2x HiDPI bitmap
  const box2x = computeViewportCropBox(
    { left: 220, top: 140, width: 300, height: 150 },
    container,
    1600,
    1200
  );
  assert.deepEqual(box2x, { sx: 240, sy: 160, sw: 600, sh: 300 });
});

test('computeViewportCropBox normalizes reverse drags identically to forward drags', () => {
  const container = { left: 50, top: 40, width: 1000, height: 700 };
  const forward = computeViewportCropBox(
    { left: 250, top: 180, width: 200, height: 120 },
    container,
    2000,
    1400
  );
  const reverse = computeViewportCropBox(
    { left: 450, top: 300, width: -200, height: -120 },
    container,
    2000,
    1400
  );
  assert.deepEqual(reverse, forward);
});

test('computeViewportCropBox clamps overflowing boundaries and guards degenerate boxes', () => {
  const container = { left: 100, top: 50, width: 400, height: 300 };

  // Selection starts left of container and extends past bottom-right
  const clamped = computeViewportCropBox(
    { left: 60, top: 20, width: 500, height: 400 },
    container,
    800,
    600
  );
  assert.deepEqual(clamped, { sx: 0, sy: 0, sw: 800, sh: 600 });

  // Degenerate zero bitmap or container
  assert.deepEqual(
    computeViewportCropBox({ left: 10, top: 10, width: 100, height: 100 }, container, 0, 600),
    { sx: 0, sy: 0, sw: 0, sh: 0 }
  );
  assert.deepEqual(
    computeViewportCropBox({ left: 10, top: 10, width: 0, height: 50 }, container, 800, 600),
    { sx: 0, sy: 0, sw: 0, sh: 0 }
  );
});
