import { test, expect } from '@playwright/test';

test('crawler files include public navigation and keep personal pages out', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain('User-Agent: GPTBot');
  const map = await request.get('/sitemap.xml');
  expect(map.status()).toBe(200);
  const xml = await map.text();
  expect(xml).toContain('/discover</loc>');
  expect(xml).not.toMatch(/\/(account|saved|sign-in|admin|preview|share|auth)\b/);
  expect(map.headers()['set-cookie']).toBeUndefined();
});

test('organic pages expose their intent without indexing arbitrary searches', async ({ page }) => {
  await page.goto('/discover?q=coffee');
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
  await expect(page.locator('link[rel="canonical"]').first()).toHaveAttribute(
    'href',
    /\/discover$/,
  );
  await expect(page.getByRole('navigation', { name: 'Gift collections' })).toHaveCount(0);
  await page.goto('/collections/secret-santa');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Secret Santa gifts');
  await expect(page.getByRole('button', { name: 'Share', exact: true })).toBeVisible();
  const items = await page.locator('.gift-card').count();
  if (items) {
    const list = JSON.parse(
      await page.locator('script[type="application/ld+json"]').first().innerText(),
    );
    expect(list.itemListElement).toHaveLength(items);
  } else {
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
  }
});

test('private saved collection requests require login', async ({ page, request }) => {
  const response = await request.get('/saved', { maxRedirects: 0 });
  expect(response.headers()['cache-control']).toMatch(/private|no-store/);
  await page.goto('/saved');
  await expect(page.getByRole('link', {name:'Sign in to save gifts'})).toHaveAttribute('href','/sign-in?next=%2Fsaved');
  await expect(page.locator('.gift-card')).toHaveCount(0);
});
