import { test, expect } from '@playwright/test';
for (const width of [390, 768, 1440]) {
  test(`dedicated discovery and homepage links at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'Gifts worth finding' })).toBeVisible();
    await expect(page.getByRole('searchbox', { name: 'Search gifts' })).toHaveCount(0);
    await expect(page.locator('a[href="/finder"]')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Browse all gifts', exact: true })).toHaveAttribute(
      'href',
      '/discover',
    );
    await page.getByRole('link', { name: 'Explore the finds', exact: true }).click();
    await expect(page).toHaveURL('/discover', { timeout: 15000 });
    await expect(
      page.getByRole('heading', { name: 'Discover thoughtful gifts.', level: 1 }),
    ).toBeVisible();
    await expect(page.getByRole('region', { name: 'Gifts worth finding' })).toHaveCount(0);
    await expect(page.getByRole('searchbox', { name: 'Search gifts' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.evaluate(() => document.fonts.ready);
    const searchbox = page.getByRole('searchbox', { name: 'Search gifts' });
    await searchbox.focus();
    const focusBottom = await page.locator('.search-form').evaluate((form) => {
      const style = getComputedStyle(form);
      return (
        form.getBoundingClientRect().bottom +
        parseFloat(style.outlineOffset) +
        parseFloat(style.outlineWidth)
      );
    });
    expect((await page.locator('.discover-toolbar').boundingBox())!.y).toBeGreaterThanOrEqual(
      focusBottom,
    );
    await searchbox.blur();
    if (width === 1440) {
      const heading = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
      const search = (await page.getByRole('searchbox').boundingBox())!;
      expect(Math.abs(heading.y - search.y)).toBeLessThan(24);
      expect((await page.locator('#finds').boundingBox())!.y).toBeLessThan(300);
    }
    await page.screenshot({
      path: `.hallmark/screens/discover-route-${width}.png`,
      fullPage: true,
    });
    const nav = page.getByRole('navigation', {
      name: width <= 768 ? 'Mobile navigation' : 'Main navigation',
    });
    await expect(nav.getByRole('link', { name: 'Discover', exact: true })).toHaveAttribute(
      'href',
      '/discover',
    );
    await page.goto('/?interest=coffee&budget=1000');
    await expect(page).toHaveURL(/\/discover\?.*budget=1000/, { timeout: 15000 });
    await expect(page).toHaveURL(/interest=food-drink/);
    await page.getByRole('searchbox', { name: 'Search gifts' }).fill('ceramic');
    await page.getByRole('button', { name: 'Find gifts', exact: true }).click();
    await expect(page).toHaveURL(/\/discover\?.*q=ceramic/, { timeout: 15000 });
    await expect(page).toHaveURL(/budget=1000/);
    await page.getByRole('link', { name: 'Clear filters', exact: true }).click();
    await expect(page).toHaveURL('/discover', { timeout: 15000 });
    await page.goBack();
    await expect(page).toHaveURL(/q=ceramic/, { timeout: 15000 });
  });
}
