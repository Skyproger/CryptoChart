import { expect, test } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.route(/^https?:\/\/(?!127\.0\.0\.1:3190)/, (route) => route.abort());
});

test('opens a coin from the catalog and switches chart period', async ({ page }) => {
  await page.goto('/coins');
  await page.getByRole('link', { name: 'View coin' }).first().click();
  await expect(page).toHaveURL(/\/coins\/bitcoin$/);
  await expect(page.getByRole('heading', { name: 'Bitcoin' })).toBeVisible();
  await page.getByRole('button', { name: '1W' }).click();
  await expect(page.getByRole('button', { name: '1W' })).toHaveAttribute('aria-pressed', 'true');
});

test('keeps the previous chart period on failure and retries', async ({ page }) => {
  await page.goto('/coins/chart-retry');
  await page.getByRole('button', { name: '1W' }).click();
  await expect(page.getByText('Не удалось загрузить 1W')).toBeVisible();
  await expect(page.getByRole('button', { name: '1D' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Повторить' }).click();
  await expect(page.getByRole('button', { name: '1W' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '1M' }).click();
  await expect(page.getByText('За этот период данных нет')).toBeVisible();
  await expect(page.getByRole('button', { name: '1M' })).toHaveAttribute('aria-pressed', 'true');
});

test('shows coin details when the initial chart is unavailable', async ({ page }) => {
  await page.goto('/coins/missing-candles');
  await expect(page.getByRole('heading', { name: 'Missing Candles' })).toBeVisible();
  await expect(page.getByText('Не удалось загрузить 1D')).toBeVisible();
});

test('blocks another period while a request is pending', async ({ page }) => {
  await page.goto('/coins/racing-candles');
  await page.getByRole('button', { name: '1W' }).click();
  await expect(page.getByRole('button', { name: '1M' })).toBeDisabled();
  await expect(page.getByRole('button', { name: '1W' })).toHaveAttribute('aria-pressed', 'true');
});

test('pauses polling while hidden, preserves the price on failure, and retries', async ({
  page,
}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    let visibility = 'visible';
    Object.defineProperty(document, 'visibilityState', { get: () => visibility });
    window.setTestVisibility = (value) => {
      visibility = value;
      document.dispatchEvent(new Event('visibilitychange'));
    };
  });

  const requests = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.headers()['next-action']) requests.push(request);
  });
  await page.goto('/coins/poll-retry');
  await expect(page.locator('canvas').first()).toBeVisible();
  await page.evaluate(() => window.setTestVisibility('hidden'));
  await page.clock.fastForward(65_000);
  expect(requests).toHaveLength(0);

  await page.evaluate(() => window.setTestVisibility('visible'));
  await expect(page.getByText('Не удалось обновить')).toBeVisible();
  await expect(page.getByRole('heading', { name: '$125.00' })).toBeVisible();
  await page.getByRole('button', { name: 'Повторить' }).click();
  await expect(page.getByRole('heading', { name: '$130.00' })).toBeVisible();
  await expect(page.getByText('Не удалось обновить')).toHaveCount(0);
  expect(requests).toHaveLength(2);
});
