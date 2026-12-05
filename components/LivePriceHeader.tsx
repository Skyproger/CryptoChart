'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import CoinHeader from '@/components/CoinHeader';
import { getLivePrice } from '@/lib/coingecko.actions';

const POLL_INTERVAL_MS = 60_000;

interface LivePriceHeaderProps {
  coinId: string;
  name: string;
  image: string;
  initialPrice: number;
  initialPriceChangePercentage24h: number;
  initialUpdatedAt: string | undefined;
  priceChangePercentage30d: number;
  priceChange24h: number;
}

const LivePriceHeader = ({
  coinId,
  name,
  image,
  initialPrice,
  initialPriceChangePercentage24h,
  initialUpdatedAt,
  priceChangePercentage30d,
  priceChange24h,
}: LivePriceHeaderProps) => {
  const [quote, setQuote] = useState({
    price: initialPrice,
    change24h: initialPriceChangePercentage24h,
    updatedAt: initialUpdatedAt,
  });
  const [refreshError, setRefreshError] = useState<string>();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const lastAttempt = useRef(0);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current || document.visibilityState !== 'visible') return;

    inFlight.current = true;
    lastAttempt.current = Date.now();
    setIsRefreshing(true);
    try {
      const result = await getLivePrice(coinId);
      if (!result.ok) {
        setRefreshError(
          result.rateLimited ? 'Не удалось обновить · лимит CoinGecko' : 'Не удалось обновить',
        );
        return;
      }

      const { usd, usd_24h_change, last_updated_at } = result.data;
      const timestamp = new Date(Number(last_updated_at) * 1000);
      setQuote((previous) => ({
        price: usd,
        change24h: typeof usd_24h_change === 'number' ? usd_24h_change : previous.change24h,
        updatedAt: Number.isFinite(timestamp.getTime())
          ? timestamp.toISOString()
          : new Date().toISOString(),
      }));
      setRefreshError(undefined);
    } catch {
      setRefreshError('Не удалось обновить');
    } finally {
      inFlight.current = false;
      setIsRefreshing(false);
    }
  }, [coinId]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let active = true;
    const openedAt = Date.now();

    function schedule() {
      clearTimeout(timer);
      if (!active || document.visibilityState !== 'visible') return;
      const elapsed = Date.now() - Math.max(openedAt, lastAttempt.current);
      timer = setTimeout(
        async () => {
          if (Date.now() - Math.max(openedAt, lastAttempt.current) >= POLL_INTERVAL_MS) {
            await refresh();
          }
          schedule();
        },
        Math.max(inFlight.current ? POLL_INTERVAL_MS : 0, POLL_INTERVAL_MS - elapsed),
      );
    }

    document.addEventListener('visibilitychange', schedule);
    schedule();
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [refresh]);

  return (
    <>
      <CoinHeader
        name={name}
        image={image}
        livePrice={quote.price}
        livePriceChangePercentage24h={quote.change24h}
        priceChangePercentage30d={priceChangePercentage30d}
        priceChange24h={priceChange24h}
      />
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <p role="status" className={refreshError ? 'text-amber-300' : 'text-purple-100/60'}>
          {refreshError && <span>{refreshError}. </span>}
          {quote.updatedAt && Number.isFinite(Date.parse(quote.updatedAt)) && (
            <>
              Данные на{' '}
              <time dateTime={quote.updatedAt}>
                {new Date(quote.updatedAt).toISOString().slice(0, 16).replace('T', ' ')} UTC
              </time>
            </>
          )}
        </p>
        {refreshError && (
          <button
            type="button"
            className="underline disabled:opacity-50"
            onClick={refresh}
            disabled={isRefreshing}
          >
            {isRefreshing ? 'Обновление…' : 'Повторить'}
          </button>
        )}
      </div>
    </>
  );
};

export default LivePriceHeader;
