import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:3190',
    channel: process.env.PLAYWRIGHT_CHROME_CHANNEL,
  },
  webServer: {
    command: 'node tests/browser/start.mjs',
    url: 'http://127.0.0.1:3190/coins',
    timeout: 180_000,
  },
});
