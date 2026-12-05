import type { Metadata } from 'next';
import { Heatmap } from './components/Heatmap';
import { Globe3D } from './components/Globe3D';
import { connection } from 'next/server';
import { fetcher } from '@/lib/coingecko';
import { MarketRequestError } from '@/components/MarketRequestError';
import type { MarketCoin } from './lib/market-coin';
import './globalss.css';

export const metadata: Metadata = {
  title: 'CryptoChart Terminal',
  description: 'Crypto market terminal — global stats, heatmap and 3D exchange globe.',
};

export default async function Home() {
  await connection();
  let coins;
  try {
    coins = await fetcher<MarketCoin[]>('/coins/markets', {
      vs_currency: 'usd',
      order: 'market_cap_desc',
      per_page: 15,
      page: 1,
      sparkline: false,
      price_change_percentage: '24h',
    });
    if (!Array.isArray(coins)) throw new Error('Invalid market data');
  } catch (error) {
    console.error('Failed to load the market terminal', error);
    return <MarketRequestError message="Не удалось загрузить данные рынка." />;
  }

  return (
    <main className="earth-page flex min-h-screen flex-col">
      <section className="grid flex-1 gap-3 p-3 lg:grid-cols-6">
        <div
          id="globe"
          className="lg:col-span-4 h-[75vh] lg:h-auto min-h-[560px] order-1 lg:order-2"
        >
          <Globe3D coins={coins} />
        </div>
        <div
          id="heatmap"
          className="lg:col-span-2 h-[70vh] lg:h-auto min-h-[520px] order-2 lg:order-1"
        >
          <Heatmap coins={coins} />
        </div>
      </section>
    </main>
  );
}
