import { test, expect } from '@playwright/test';

test('sign-in gift blooms, replays by keyboard and respects reduced motion', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/sign-in');
  const scene = page.getByRole('figure', { name: 'A paper gift blooming with flowers' });
  await expect(scene).toBeVisible();
  await expect(scene).toHaveAttribute('data-state', 'bloomed', { timeout: 10000 });
  const replay = page.getByRole('button', { name: 'Make it bloom' });
  await replay.focus();
  await page.keyboard.press('Enter');
  await expect(scene).toHaveAttribute('data-state', 'blooming');
  await expect(scene).toHaveAttribute('data-state', 'bloomed');
  await page.screenshot({ path: '.hallmark/screens/sign-in-garden-1440.png', fullPage: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(replay).toBeHidden();
  await expect(scene).toBeVisible();
  const lid = scene.locator('.garden-lid');
  const still = await lid.evaluate((element) => getComputedStyle(element).transform);
  await page.getByLabel('Your email').fill('shopper@example.com');
  expect(await lid.evaluate((element) => getComputedStyle(element).transform)).toBe(still);
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(scene).toBeHidden();
    await expect(page.getByLabel('Your email')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `.hallmark/screens/sign-in-garden-${width}.png`, fullPage: true });
  }
  await page.getByRole('link', { name: 'Keep exploring', exact: true }).click();
  await expect(page).toHaveURL('/discover', { timeout: 15000 });
  expect(errors).toEqual([]);
});
