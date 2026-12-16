import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test('the bow wiggles, the box shakes without floating, then both rest', async ({ page }) => {
  await page.goto('/preview');
  const gift = page.getByTestId('gift-surprise');
  await expect(gift.locator('.parcel-bow')).toHaveCSS('animation-play-state', 'running');
  const samples = await gift.evaluate((root) => {
    const box = root.querySelector('.parcel-object')!;
    const bow = root.querySelector('.parcel-bow')!;
    const motions = [...box.getAnimations(), ...bow.getAnimations()];
    return [0, 950, 1100, 2000, 4500].map((time) => {
      for (const motion of motions) {
        motion.pause();
        motion.currentTime = time;
      }
      return {
        box: parseFloat(getComputedStyle(box).rotate),
        bow: parseFloat(getComputedStyle(bow).rotate),
        lift: getComputedStyle(box).translate,
      };
    });
  });
  const [start, left, right, settled, resting] = samples;
  expect(left.bow).toBeLessThan(left.box);
  expect(left.box).toBeLessThan(0);
  expect(right.bow).toBeGreaterThan(right.box);
  expect(right.box).toBeGreaterThan(0);
  expect(samples.every((sample) => sample.lift === 'none')).toBe(true);
  expect(settled).toEqual(start);
  expect(resting).toEqual(start);
});

for (const interrupt of [false, true]) {
  test(`mobile Back restores only the artwork ${interrupt ? 'during' : 'after'} unwrapping`, async ({
    page,
  }) => {
    await page.goto('/');
    const gift = page.getByTestId('gift-surprise');
    const box = gift.locator('.parcel-object');
    const open = gift.getByRole('button', { name: 'Open your surprise gift' });
    const wrap = gift.getByRole('button', { name: 'Wrap it again' });
    await expect(box).toHaveCSS('animation-play-state', 'running');
    await open.tap();
    if (interrupt) await expect(gift).toHaveAttribute('data-phase', 'opening');
    else await expect(wrap).toBeVisible();
    await page.locator('.mobile-nav a[href="/saved"]').tap();
    await expect(page).toHaveURL(/\/saved$/);
    await expect(gift).toBeHidden();
    await page.goBack();
    await expect(gift).toHaveAttribute('data-phase', 'open');
    await expect(box).toBeHidden();
    await expect(gift.locator('.surprise-artwork')).toBeVisible();
    await wrap.tap();
    await expect(open).toBeEnabled();
    await expect(gift.locator('.gift-surprise__reveal')).toBeHidden();
    await expect(box).toBeVisible();
    await expect(box).toHaveCSS('animation-play-state', 'running');
    await open.tap();
    await expect(wrap).toBeVisible();
    await expect(box).toBeHidden();
  });
}

test('reduced motion keeps the mobile gift still and usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/preview');
  const gift = page.getByTestId('gift-surprise');
  await expect(gift.locator('.parcel-object')).toHaveCSS('animation-name', 'none');
  await expect(gift.locator('.parcel-bow')).toHaveCSS('animation-name', 'none');
  await gift.getByRole('button', { name: 'Open your surprise gift' }).tap();
  await expect(gift.locator('.parcel-object')).toBeHidden();
  await gift.getByRole('button', { name: 'Wrap it again' }).tap();
  await expect(gift.locator('.parcel-object')).toBeVisible();
});
