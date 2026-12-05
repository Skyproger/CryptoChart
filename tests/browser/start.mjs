import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { startCoinGeckoMock } from './mock-coingecko.mjs';

// A unique API URL keeps this run independent of Next's persistent fetch cache.
const prefix = `/${randomUUID()}`;
const mock = startCoinGeckoMock(3191, prefix);
await once(mock, 'listening');
const env = {
  ...process.env,
  CRYPTOCHART_BROWSER_TEST: '1',
  COINGECKO_BASE_URL: `http://127.0.0.1:3191${prefix}`,
  COINGECKO_API_KEY: 'test-key',
  NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID: 'test-project',
  NEXT_TELEMETRY_DISABLED: '1',
};

let next;
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    next?.kill(signal);
    mock.close();
  });
}

function runNext(...args) {
  next = spawn(process.execPath, ['node_modules/next/dist/bin/next', ...args], {
    env,
    stdio: 'inherit',
  });
  return once(next, 'exit');
}

try {
  const [buildCode] = await runNext('build');
  if (buildCode === 0) {
    const [startCode] = await runNext('start', '--hostname', '127.0.0.1', '--port', '3190');
    process.exitCode = startCode ?? 0;
  } else {
    process.exitCode = buildCode ?? 1;
  }
} finally {
  mock.close();
}
