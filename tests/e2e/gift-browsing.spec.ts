import { expect, test } from '@playwright/test';
import { encodeCursor } from '../../lib/domain';

test('more gifts keeps the grid and filters, blocks repeats and retries a failed batch', async ({
  page,
}) => {
  await page.goto('/discover?budget=100000');
  const more = page.locator('.gift-more button');
  const cards = page.locator('#finds .gift-card');
  await expect(page.locator('#finds')).toBeVisible();
  test.skip(!(await more.count()), 'Needs more than one batch of published gifts.');
  const before = await cards.locator('h3 a').allTextContents();
  let calls = 0;
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/gifts?*', async (route) => {
    calls++;
    if (calls === 1) {
      await hold;
      await route.fulfill({ status: 503 });
    } else await route.continue();
  });
  await more.scrollIntoViewIfNeeded();
  await more.click();
  await expect(more).toHaveText('Loading gifts…');
  await more.dispatchEvent('click');
  await expect(cards).toHaveCount(before.length);
  await expect.poll(() => calls).toBe(1);
  release();
  await expect(more).toHaveText('Try again');
  const response = page.waitForResponse((r) => r.url().includes('/api/gifts?'));
  await more.press('Enter');
  const batch = await response;
  expect(batch.ok()).toBeTruthy();
  expect(new URL(batch.url()).searchParams.get('budget')).toBe('100000');
  expect(batch.headers()['cache-control']).toContain('no-store');
  await expect.poll(() => cards.count()).toBeGreaterThan(before.length);
  expect((await cards.locator('h3 a').allTextContents()).slice(0, before.length)).toEqual(before);
  await expect(cards.nth(before.length).locator('h3 a')).toBeFocused();
  await expect(page).toHaveURL('/discover?budget=100000');
  expect(calls).toBe(2);
});

test('gift batches reject invalid cursors and require a session for saved items', async ({
  request,
}) => {
  const cursor = encodeCursor({
    curated_rank: 1,
    id: 'd0000000-0000-4000-8000-000000000001',
    created_at: '2026-11-01T10:00:00Z',
  });
  expect((await request.get('/api/gifts?cursor=invalid')).status()).toBe(400);
  expect((await request.get('/api/gifts?saved=1&cursor=' + cursor)).status()).toBe(401);
});

for (const [width, height] of [
  [390, 844],
  [844, 390],
  [1440, 900],
]) {
  test(`fullscreen gallery keeps the selected photo at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/preview/d0000000-0000-4000-8000-000000000002');
    const trigger = page.locator('.gallery-frame');
    await expect(trigger.locator('img')).toHaveAttribute('data-ready', 'true');
    await page.getByRole('button', { name: 'View photo 2 of 3' }).click();
    await trigger.click();
    const viewer = page.getByRole('dialog', { name: 'A quiet morning journaling set' });
    await expect(viewer).toBeVisible();
    await expect(viewer.locator('img')).toHaveAttribute('src', /cup/);
    await expect(viewer.locator('img')).toHaveCSS('object-fit', 'contain');
    expect(await viewer.boundingBox()).toEqual({ x: 0, y: 0, width, height });
    await page.keyboard.press('ArrowRight');
    await expect(viewer).toContainText('Photo 3 of 3');
    await viewer.getByRole('button', { name: 'Next photo' }).click();
    await expect(viewer).toContainText('Photo 1 of 3');
    const stage = viewer.locator('.gift-lightbox-stage');
    await stage.dispatchEvent('touchstart', {
      touches: [{ identifier: 1, clientX: 210, clientY: 170 }],
    });
    await stage.dispatchEvent('touchend', {
      changedTouches: [{ identifier: 1, clientX: 90, clientY: 170 }],
    });
    await expect(viewer).toContainText('Photo 2 of 3');
    await viewer.getByRole('button', { name: 'Previous photo' }).click();
    await expect(viewer.locator('img')).toHaveAttribute('data-ready', 'true');
    await page.keyboard.press('Escape');
    await expect(viewer).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(page.locator('.gallery-position')).toHaveText('Photo 1 of 3');
    await trigger.press('Enter');
    await viewer.getByRole('button', { name: 'Close photo' }).click();
    await expect(viewer).toHaveCount(0);
  });
}
