import assert from 'node:assert/strict';
import test from 'node:test';
import { convertOHLCData } from '../lib/candles.ts';

test('converts milliseconds, sorts candles and keeps one per second', () => {
  const input = [
    [3000, 3, 5, 1, 4],
    [1000, 1, 3, 0, 2],
    [3900, 8, 9, 6, 8],
  ];

  assert.deepEqual(convertOHLCData(input), [
    { time: 1, open: 1, high: 3, low: 0, close: 2 },
    { time: 3, open: 3, high: 5, low: 1, close: 4 },
  ]);
  assert.equal(input[0][0], 3000);
});

test('accepts empty input and discards malformed candles', () => {
  assert.deepEqual(convertOHLCData([]), []);
  assert.deepEqual(convertOHLCData({}), []);
  assert.deepEqual(
    convertOHLCData([null, [1000, 1], [1000, 1, 0, 0, 2], [Infinity, 1, 2, 0, 2]]),
    [],
  );
});
