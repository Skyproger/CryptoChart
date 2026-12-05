import type { UTCTimestamp } from 'lightweight-charts';

export function convertOHLCData(data: unknown) {
  const candles = new Map<
    UTCTimestamp,
    { time: UTCTimestamp; open: number; high: number; low: number; close: number }
  >();

  if (!Array.isArray(data)) return [];

  for (const row of data) {
    if (
      !Array.isArray(row) ||
      row.length < 5 ||
      !row.slice(0, 5).every((value) => typeof value === 'number' && Number.isFinite(value))
    ) {
      continue;
    }

    const [milliseconds, open, high, low, close] = row as OHLCData;
    if (high < Math.max(open, close) || low > Math.min(open, close)) continue;
    const time = Math.floor(milliseconds / 1000) as UTCTimestamp;
    if (!candles.has(time)) candles.set(time, { time, open, high, low, close });
  }

  return Array.from(candles.values()).sort((a, b) => a.time - b.time);
}
