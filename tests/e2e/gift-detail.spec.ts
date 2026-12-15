import { expect, test } from '@playwright/test';

for (const width of [390, 768, 1440]) {
  test(`gift details put price and source before the story at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/preview/d0000000-0000-4000-8000-000000000003');
    await expect(page.locator('.gift-offer')).toContainText('₹450 paid');
    await expect(page.locator('.gift-offer time')).toHaveAttribute('datetime', '2026-11-01');
    await expect(page.locator('.gift-source')).toHaveText('Neighbourhood nursery');
    await expect(page.locator('.gift-context')).toContainText('Recipient’s reaction');
    await page.evaluate(() => document.fonts.ready);
    const positions = await page
      .locator(
        '.detail-summary h1, .gift-offer, .detail-actions, .story-description, .gift-context',
      )
      .evaluateAll((nodes) => nodes.map((el) => el.getBoundingClientRect().top));
    expect(positions).toHaveLength(5);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    const photo = (await page.locator('.detail-photo').boundingBox())!;
    if (width === 390) {
      expect(photo.y).toBeGreaterThan(positions[1]);
      expect(photo.y + photo.height).toBeLessThanOrEqual(positions[2]);
    } else {
      expect(Math.abs(photo.y - positions[0])).toBeLessThan(2);
    }
    await expect(page.locator('.detail-actions a[href^="/go/"]')).toHaveCount(0);
  });
}
