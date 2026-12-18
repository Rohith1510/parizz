import { test, expect } from '@playwright/test';

test('a gift has one detail link and the photo opens it by touch', async ({ browser, baseURL }) => {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  try {
    await page.goto('/preview');
    const card = page.locator('.gift-card').first();
    const link = card.getByRole('link');
    await expect(link).toHaveCount(1);
    const href = await link.getAttribute('href');
    const photo = card.locator('.gift-photo');
    await photo.scrollIntoViewIfNeeded();
    const bounds = (await photo.boundingBox())!;
    await page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await expect(page).toHaveURL(href!, { timeout: 15000 });
  } finally {
    await page.close();
  }
});

test('navigation stays current and sign-in mode changes keep focus with reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto('/sign-in');
  await expect(page.getByRole('banner').getByRole('link', { name: 'Sign in' })).toBeVisible();
  await expect(page.locator('.mobile-nav')).toHaveCount(0);
  const forgot = page.getByRole('button', { name: 'Forgot password?' });
  await forgot.press('Enter');
  const heading = page.getByRole('heading', { name: 'Reset your password' });
  await expect(heading).toBeFocused();
  await expect(heading).toHaveCSS('animation-name', 'none');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Discover' }).click();
  await expect(page.locator('.mobile-nav [aria-current]')).toHaveText('Discover');
  await expect(page.locator('.discover-heading h1')).toBeVisible({ timeout: 15000 });
  expect(
    await page
      .locator('.ink-stroke')
      .first()
      .evaluate((node) => getComputedStyle(node, '::after').animationName),
  ).toBe('none');
});

test('opening the gift leaves focus alone when the shopper moves on', async ({ page }) => {
  await page.goto('/preview');
  const gift = page.getByTestId('gift-surprise');
  await gift.getByRole('button', { name: 'Open your surprise gift' }).press('Enter');
  const explore = page.getByRole('link', { name: 'Explore the finds' });
  await explore.focus();
  await expect(gift.getByRole('button', { name: 'Wrap it again' })).toBeVisible({ timeout: 10000 });
  await expect(explore).toBeFocused();
});
