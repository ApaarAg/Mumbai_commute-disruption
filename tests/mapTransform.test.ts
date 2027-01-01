import assert from 'node:assert/strict';
import test from 'node:test';
import { clampMapScale, zoomMapAtPoint } from '../src/utils/mapTransform';

test('clamps map zoom to its supported range', () => {
  assert.equal(clampMapScale(0.1), 0.8);
  assert.equal(clampMapScale(3), 2.5);
  assert.equal(clampMapScale(1.5), 1.5);
});

test('keeps the point under the cursor fixed while zooming', () => {
  const pan = zoomMapAtPoint(1, { x: 10, y: -20 }, 2, { x: 50, y: 30 });

  assert.deepEqual(pan, { x: -30, y: -70 });
  assert.deepEqual(
    { x: (50 - 10) * 1, y: (30 + 20) * 1 },
    { x: (50 - pan.x) * 0.5, y: (30 - pan.y) * 0.5 },
  );
});
