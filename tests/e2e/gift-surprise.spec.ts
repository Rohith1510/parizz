import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test('ribbons untie and the gift reforms across repeated opening cycles', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const gift = page.getByTestId('gift-surprise');
  const trigger = gift.getByRole('button', { name: 'Open your surprise gift' });
  const bow = gift.locator('.parcel-bow__left');
  for (let cycle = 0; cycle < 2; cycle++) {
    await trigger.click();
    await expect(gift).toHaveAttribute('aria-busy', 'true');
    await expect
      .poll(() => bow.evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBeLessThan(0.1);
    await expect(gift).toHaveAttribute('aria-busy', 'false');
    await expect(gift.locator('.gift-surprise__reveal').getByRole('link')).toBeFocused();
    await gift.getByRole('button', { name: 'Wrap it again' }).click();
    await expect(gift.getByRole('button', { name: 'Wrapping…' })).toBeDisabled();
    await expect(trigger).toBeFocused();
    await expect(gift).toHaveAttribute('aria-busy', 'false');
    await expect.poll(() => bow.evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1);
    await expect
      .poll(() =>
        gift
          .locator('.parcel-body__ribbon')
          .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m22),
      )
      .toBe(1);
  }
});

for (const width of [390, 768, 1440]) {
  test(`Hum scenery and gift unwrapping at ${width}px`, async ({ page }) => {
    await mkdir('.hallmark/screens', { recursive: true });
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const logo = page.getByRole('banner').getByRole('link', { name: 'Parizz home' }).locator('img');
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute('src', /(?:Logo|nav_logo)\.png/i);
    const hero = page.getByRole('region', { name: 'Gifts worth finding' });
    await expect(hero.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(hero.getByRole('button', { name: 'Open your surprise gift' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await hero.screenshot({ path: `.hallmark/screens/hero-closed-${width}.png` });
    await hero.getByRole('button', { name: 'Open your surprise gift' }).click();
    const reveal = hero.locator('.gift-surprise__reveal');
    await expect(reveal).toHaveAttribute('aria-hidden', 'false');
    await expect(reveal.getByRole('link')).toBeFocused();
    const bounds = await reveal.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    await expect(reveal.getByRole('img', { name: /joyful paper-cut collection/ })).toBeVisible();
    await expect(reveal.locator('img')).toHaveCount(0);
    await expect(reveal.locator('.surprise-artwork')).toHaveAttribute('data-state', 'settled');
    await hero.screenshot({ path: `.hallmark/screens/hero-open-${width}.png` });
    await hero.getByRole('button', { name: 'Wrap it again' }).click();
    await expect(hero.getByRole('button', { name: 'Open your surprise gift' })).toBeFocused();
    await expect(reveal).toHaveAttribute('inert', '');
    await page.locator('.hum-mast').screenshot({ path: `.hallmark/screens/footer-${width}.png` });
    expect(errors).toEqual([]);
  });
}

test('gift opens by keyboard with reduced motion and links to the actual preview gift', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/preview');
  const gift = page.getByTestId('gift-surprise');
  const trigger = gift.getByRole('button', { name: 'Open your surprise gift' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(gift).toHaveAttribute('aria-busy', 'false');
  const link = gift.getByRole('link', { name: 'Explore this sample find' });
  await expect(link).toBeFocused();
  await expect(link).toHaveAttribute('href', '/preview/d0000000-0000-4000-8000-000000000001');
  await expect(gift.getByText('An illustrated surprise, made for Parizz.')).toBeVisible();
  await gift.getByRole('button', { name: 'Wrap it again' }).click();
  await page.keyboard.press('Space');
  await expect(link).toBeFocused();
  await link.click();
  await expect(page).toHaveURL('/preview/d0000000-0000-4000-8000-000000000001', { timeout: 15000 });
  await expect(
    page.getByRole('heading', { name: 'A mug with a little more character', level: 1 }),
  ).toBeVisible();
});

test('gift lifts and tilts toward the mouse, then unwraps after hovering', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const hero = page.getByRole('region', { name: 'Gifts worth finding' });
  const button = hero.getByRole('button', { name: 'Open your surprise gift' });
  const parcel = hero.locator('.parcel-object');
  const resting = await parcel.evaluate((el) => getComputedStyle(el).transform);
  const bounds = (await button.boundingBox())!;
  await button.hover({ position: { x: bounds.width * 0.75, y: bounds.height * 0.3 } });
  await expect
    .poll(() => parcel.evaluate((el) => getComputedStyle(el).transform))
    .not.toBe(resting);
  await expect
    .poll(() => parcel.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42))
    .toBeLessThan(-10);
  await hero.screenshot({ path: '.hallmark/screens/hero-hover-1440.png' });
  await page.mouse.move(0, 0);
  await expect
    .poll(() =>
      parcel.evaluate((el) => Math.abs(new DOMMatrix(getComputedStyle(el).transform).m42)),
    )
    .toBeLessThan(0.1);
  await button.click();
  await expect(hero.getByRole('heading', { name: 'A little unexpected joy.' })).toBeVisible();
  await expect(hero.locator('.gift-surprise__reveal').getByRole('link')).toBeFocused();
});
