import assert from 'node:assert/strict';
import test from 'node:test';
import { squarify } from '../app/earth/lib/treemap.ts';

test('fills the available area in proportion to positive market cap', () => {
  const rects = squarify(
    [
      { value: 3, payload: 'A' },
      { value: 1, payload: 'B' },
      { value: 0, payload: 'ignored' },
      { value: NaN, payload: 'ignored' },
      { value: -1, payload: 'ignored' },
    ],
    100,
    60,
  );
  assert.equal(rects.length, 2);
  assert.deepEqual(
    rects.map(({ w, h, payload }) => [payload, Math.round(w * h)]),
    [
      ['A', 4500],
      ['B', 1500],
    ],
  );
  for (const { x, y, w, h } of rects) {
    assert.ok(x >= 0 && y >= 0 && x + w <= 100 && y + h <= 60);
  }
});

test('handles empty input, invalid dimensions and finite values with an overflowing sum', () => {
  const large = [
    { value: Number.MAX_VALUE, payload: 'A' },
    { value: Number.MAX_VALUE, payload: 'B' },
  ];
  assert.deepEqual(squarify([], 100, 100), []);
  assert.deepEqual(squarify(large, Infinity, 100), []);
  assert.deepEqual(squarify(large, 100, 0), []);
  assert.deepEqual(
    squarify(large, 100, 100).map(({ w, h }) => w * h),
    [5000, 5000],
  );
});
