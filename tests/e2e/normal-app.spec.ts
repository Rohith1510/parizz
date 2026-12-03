import { test, expect } from '@playwright/test';
test('stories and finder work without language or microphone controls', async ({
  page,
  request,
  context,
  baseURL,
}) => {
  await context.addCookies([{ name: 'parizz_visitor', value: 'retired', url: baseURL! }]);
  const events: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/api/events')) events.push(req.url());
  });
  await page.goto('/discover');
  await expect(page.getByRole('searchbox', { name: 'Search gifts' })).toBeVisible();
  expect((await context.cookies()).some((cookie) => cookie.name === 'parizz_visitor')).toBe(false);
  await page.goto('/preview/d0000000-0000-4000-8000-000000000001');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('mug');
  await expect(page.getByText('Read the story in', { exact: true })).toHaveCount(0);
  await expect(page.locator('#story-language')).toHaveCount(0);
  await page.goto('/finder');
  await expect(page.getByRole('radio', { name: 'Friend', exact: true })).toBeVisible();
  await expect(page.locator('.voice-control')).toHaveCount(0);
  for (const endpoint of ['/api/translations', '/api/voice', '/api/events']) {
    expect((await request.post(endpoint)).status()).toBe(404);
  }
  expect(events).toEqual([]);
});
