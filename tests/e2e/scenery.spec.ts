import { test, expect } from '@playwright/test';

for (const width of [390, 768, 1440]) {
  test(`hero and footer breeze pauses and respects reduced motion at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    const hero = page.locator('.hum-scenery--hero');
    const footer = page.locator('.hum-scenery--footer');
    await expect(hero).toHaveAttribute('data-motion', 'running');
    const plant = hero.locator('.hum-plot--front .hum-plant').first();
    expect(await plant.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);
    const before = await plant.evaluate((el) => getComputedStyle(el).transform);
    await expect
      .poll(() => plant.evaluate((el) => getComputedStyle(el).transform))
      .not.toBe(before);
    await page.getByRole('button', { name: 'Pause hero scenery', exact: true }).click();
    await expect(hero).toHaveAttribute('data-motion', 'paused');
    const still = await plant.evaluate((el) => getComputedStyle(el).transform);
    await page.getByRole('button', { name: 'Play hero scenery', exact: true }).focus();
    expect(await plant.evaluate((el) => getComputedStyle(el).transform)).toBe(still);
    await page.getByRole('button', { name: 'Play hero scenery', exact: true }).click();
    await expect(hero).toHaveAttribute('data-motion', 'running');
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toHaveAttribute('data-motion', 'running');
    await expect(hero).toHaveAttribute('data-motion', 'offscreen');
    const paper = footer.locator('.hum-soil--mint');
    expect(await paper.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);
    const paperBefore = await paper.evaluate((el) => getComputedStyle(el).transform);
    await expect
      .poll(() => paper.evaluate((el) => getComputedStyle(el).transform))
      .not.toBe(paperBefore);
    await page.getByRole('button', { name: 'Pause footer scenery', exact: true }).click();
    await expect(footer).toHaveAttribute('data-motion', 'paused');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page
      .locator('.hum-mast')
      .screenshot({ path: `.hallmark/screens/footer-breeze-${width}.png` });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(footer).toHaveAttribute('data-motion', 'reduced');
    await expect(hero).toHaveAttribute('data-motion', 'reduced');
    await expect(page.getByRole('button', { name: /(?:Play|Pause) footer scenery/ })).toBeHidden();
    await page
      .getByRole('heading', { name: 'Good gifts. Great little finds.' })
      .scrollIntoViewIfNeeded();
    await expect(page.getByRole('button', { name: /(?:Play|Pause) hero scenery/ })).toBeHidden();
    await page
      .getByRole('region', { name: 'Gifts worth finding' })
      .screenshot({ path: `.hallmark/screens/hero-breeze-${width}.png` });
    await page.getByRole('link', { name: 'Explore the finds', exact: true }).click();
    await expect(page).toHaveURL('/discover', { timeout: 15000 });
    expect(errors).toEqual([]);
  });
}
