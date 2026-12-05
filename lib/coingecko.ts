import 'server-only';
import qs from 'query-string';

const BASE_URL = process.env.COINGECKO_BASE_URL?.replace(/\/+$/, '');
const API_KEY = process.env.COINGECKO_API_KEY;

if (!BASE_URL) throw new Error('Could not get base url');
if (!API_KEY) throw new Error('Could not get api key');

const DEFAULT_CACHE_SECONDS = 60;
const DEFAULT_RATE_LIMIT_PAUSE_MS = 60_000;
let retryAt = 0;

export class CoinGeckoRateLimitError extends Error {
  constructor() {
    super('CoinGecko rate limit reached');
  }
}

function getRetryAt(header: string | null) {
  const now = Date.now();
  const seconds = Number(header);
  if (header?.trim() && Number.isFinite(seconds) && seconds > 0) {
    return now + seconds * 1000;
  }
  const date = header ? Date.parse(header) : NaN;
  return date > now ? date : now + DEFAULT_RATE_LIMIT_PAUSE_MS;
}

export async function fetcher<T>(
  endpoint: string,
  params?: QueryParams,
  revalidate = DEFAULT_CACHE_SECONDS,
): Promise<T> {
  if (Date.now() < retryAt) throw new CoinGeckoRateLimitError();

  const url = qs.stringifyUrl(
    {
      url: `${BASE_URL}${endpoint}`,
      query: params,
    },
    { skipEmptyString: true, skipNull: true },
  );
  const response = await fetch(url, {
    headers: {
      'x-cg-demo-api-key': API_KEY!,
      accept: 'application/json',
    },
    next: { revalidate },
    signal: AbortSignal.timeout(8000),
  });

  if (response.status === 429) {
    retryAt = Math.max(retryAt, getRetryAt(response.headers.get('retry-after')));
    throw new CoinGeckoRateLimitError();
  }
  if (!response.ok) {
    throw new Error(`CoinGecko ${endpoint} returned HTTP ${response.status}`);
  }
  return response.json();
}
