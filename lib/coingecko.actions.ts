'use server';

import { CoinGeckoRateLimitError, fetcher } from './coingecko';
import { PERIOD_CONFIG } from '@/constants';

type Price = { usd: number; usd_24h_change?: number; last_updated_at?: number };

function failure(error: unknown) {
  console.error('CoinGecko request failed', error);
  return {
    ok: false as const,
    rateLimited: error instanceof CoinGeckoRateLimitError,
  };
}

export async function getLivePrice(coinId: string) {
  try {
    const prices = await fetcher<Record<string, Price>>('/simple/price', {
      ids: coinId,
      vs_currencies: 'usd',
      include_24hr_change: true,
      include_last_updated_at: true,
    });
    const data = prices?.[coinId];
    if (!data || !Number.isFinite(data.usd)) throw new Error('Missing USD price');
    return { ok: true as const, data };
  } catch (error) {
    return failure(error);
  }
}

export async function getCandles(coinId: string, period: Period) {
  try {
    if (!Object.hasOwn(PERIOD_CONFIG, period)) throw new Error('Unsupported chart period');
    const data = await fetcher<OHLCData[]>(`/coins/${encodeURIComponent(coinId)}/ohlc`, {
      vs_currency: 'usd',
      days: PERIOD_CONFIG[period].days,
      precision: 'full',
    });
    if (!Array.isArray(data)) throw new Error('Invalid OHLC response');
    return { ok: true as const, data };
  } catch (error) {
    return failure(error);
  }
}
