import { createServer } from 'node:http';

const marketCoin = (id, name, symbol, price, rank) => ({
  id,
  name,
  symbol,
  image: '/favicon.ico',
  current_price: price,
  market_cap: price * 1000,
  market_cap_rank: rank,
  total_volume: 10,
  price_change_percentage_24h: 2,
});
const market = [
  marketCoin('bitcoin', 'Bitcoin', 'btc', 100, 1),
  marketCoin('ethereum', 'Ethereum', 'eth', 50, 2),
  marketCoin('chart-retry', 'Chart Retry', 'chart', 75, 3),
  marketCoin('poll-retry', 'Poll Retry', 'poll', 125, 4),
  marketCoin('missing-candles', 'Missing Candles', 'mc', 150, 5),
  marketCoin('racing-candles', 'Racing Candles', 'race', 175, 6),
];
const attempts = new Map();

export function startCoinGeckoMock(port, prefix = '') {
  return createServer((request, response) => {
    const requestUrl = new URL(`http://localhost${request.url}`);
    const pathname = requestUrl.pathname.slice(prefix.length).replace(/^\/+/, '/');
    const { searchParams } = requestUrl;
    const send = (data, status = 200) =>
      response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(data));
    if (pathname === '/coins/markets') return send(market);
    if (pathname === '/search/trending') return send({ coins: [] });
    if (pathname === '/coins/categories') return send([]);

    if (pathname === '/simple/price') {
      const coin = market.find(({ id }) => id === searchParams.get('ids'));
      if (!coin) return send({});
      const count = (attempts.get(request.url) ?? 0) + 1;
      attempts.set(request.url, count);
      if (coin.id === 'poll-retry' && count === 1) return send({}, 503);
      return send({ [coin.id]: { usd: coin.current_price + 5, usd_24h_change: 2 } });
    }

    const [, resource, id, type] = pathname.split('/');
    const coin = market.find((item) => item.id === id);
    if (resource !== 'coins' || !coin) return send({}, 404);

    if (type === 'ohlc') {
      const days = searchParams.get('days');
      const count = (attempts.get(request.url) ?? 0) + 1;
      attempts.set(request.url, count);
      if (id === 'missing-candles' || (id === 'chart-retry' && days === '7' && count === 1)) {
        return send({}, 503);
      }
      if (days === '30') return send([]);
      if (id === 'racing-candles' && days === '7') {
        return setTimeout(() => send([[1700000000000, 1, 4, 0, 2]]), 1200);
      }

      return send([
        [1700000000000, 1, 4, 0, 2],
        [1700001800000, 2, 4, 1, 3],
      ]);
    }

    return send({
      ...coin,
      image: { large: coin.image, small: coin.image },
      market_data: {
        current_price: { usd: coin.current_price, eur: coin.current_price - 5 },
        market_cap: { usd: coin.market_cap },
        total_volume: { usd: coin.total_volume },
      },
      links: { homepage: [], blockchain_site: [], subreddit_url: '' },
    });
  }).listen(port, '127.0.0.1');
}
