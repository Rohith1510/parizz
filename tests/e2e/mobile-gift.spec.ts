import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test('portrait tablets and desktop-mode phones keep the whole gift within reach', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('.hum-scenery--hero[data-motion]').waitFor({ state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  const hero = page.locator('.hum-hero');
  for (const [width, height] of [
    [768, 1024],
    [820, 1180],
    [1032, 1376],
    [980, 1868],
  ]) {
    await page.setViewportSize({ width, height });
    const title = (await hero.locator('h1').boundingBox())!;
    const action = (await hero.getByRole('link', { name: 'Explore the finds' }).boundingBox())!;
    const parcel = (await hero.locator('.parcel-object').boundingBox())!;
    expect(title.y).toBeLessThan(height * 0.22);
    expect(parcel.y).toBeGreaterThan(action.y + action.height);
    expect(Math.abs(parcel.x + parcel.width / 2 - width / 2)).toBeLessThan(2);
    await expect(hero.locator('.present-prompt')).toBeInViewport({ ratio: 1 });
    await hero.getByRole('button', { name: 'Open your surprise gift' }).tap();
    const reset = hero.getByRole('button', { name: 'Wrap it again' });
    await expect(reset).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await reset.tap();
  }
  await page.setViewportSize({ width: 1024, height: 768 });
  const heading = (await hero.locator('h1').boundingBox())!;
  const box = (await hero.locator('.parcel-object').boundingBox())!;
  expect(box.x).toBeGreaterThan(heading.x + heading.width);
});

test('the footer opens the home guide from another page', async ({ page }) => {
  await page.goto('/about');
  await page.getByRole('contentinfo').getByRole('link', { name: 'How Parizz works' }).tap();
  await expect(page).toHaveURL(/\/#how-it-works$/);
  await expect(page.locator('#home-guide-title')).toBeInViewport();
  await expect(page.locator('.mobile-nav')).toHaveCount(0);
  await page.getByRole('contentinfo').getByRole('link', { name: 'Parizz home' }).tap();
  await expect(page.locator('.hum-hero h1')).toBeInViewport();
});

test('Home returns to the feed and the illustrated guide is reachable from the footer', async ({
  page,
}) => {
  await page.goto('/discover');
  const nav = page.getByRole('navigation', { name: 'Mobile navigation' });
  await nav.getByRole('link', { name: 'Home' }).tap();
  await expect(page).toHaveURL('/');
  await expect(nav).toHaveCount(0);
  await expect(page.locator('main h1:visible')).toHaveCount(1);
  const guide = page.getByRole('region', { name: 'How Parizz works' });
  await expect(guide.getByRole('heading', { level: 3 })).toHaveCount(4);
  await expect(page.locator('.home-finds + #how-it-works')).toBeAttached();
  await page.getByRole('contentinfo').getByRole('link', { name: 'How Parizz works' }).tap();
  await expect(guide.getByRole('heading', { level: 2 })).toBeInViewport();
  await expect(guide.locator('.about-diagram')).toHaveAttribute('data-drawn', '');
  await expect(nav).toHaveCount(0);
});

test('the home menu dismisses and the bottom bar returns while browsing', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Menu', exact: true });
  const menu = page.getByRole('navigation', { name: 'Home navigation' });
  await expect(page.locator('.mobile-nav')).toHaveCount(0);
  await expect(page.locator('.hum-mast')).toHaveCSS('padding-bottom', '0px');
  await toggle.tap();
  await expect(menu.getByRole('link', { name: 'Account' })).toHaveAttribute('href', '/account');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await toggle.tap();
  await page.touchscreen.tap(20, 365);
  await expect(menu).toBeHidden();
  await toggle.tap();
  await menu.getByRole('link', { name: 'Discover' }).tap();
  await expect(page.locator('.mobile-nav [aria-current]')).toHaveText('Discover');
  await expect(toggle).toHaveCount(0);
  await page.goBack();
  await expect(toggle).toBeVisible();
  await expect(menu).toBeHidden();
  await page.goto('/preview/share');
  await expect(page.locator('.mobile-nav')).toHaveCount(0);
});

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
  expect(left.box).toBeLessThan(-2.5);
  expect(right.bow).toBeGreaterThan(right.box);
  expect(right.box).toBeGreaterThan(2.5);
  expect(samples.every((sample) => sample.lift === 'none')).toBe(true);
  expect(settled).toEqual(start);
  expect(resting).toEqual(start);
});

test('each key plays its own reaction and repeated taps restart it', async ({ page }) => {
  await page.goto('/preview');
  const gift = page.getByTestId('gift-surprise');
  await gift.locator('.present-trigger').tap();
  await expect(gift).toHaveAttribute('data-phase', 'open');
  for (const colour of ['green', 'yellow', 'pink', 'blue', 'blue']) {
    await gift.getByRole('button', { name: `Press ${colour} key` }).tap();
    const active = await gift.evaluate((root) => {
      const symbols = Array.from(root.querySelectorAll('[data-reaction]'));
      return symbols
        .filter((group) => {
          const animations = group.getAnimations({ subtree: true });
          if (!animations.length || animations.some((a) => a.playState === 'paused')) return false;
          animations.forEach((animation) => {
            animation.pause();
            animation.currentTime = 375;
          });
          return Array.from(group.querySelectorAll('path')).every(
            (path) => Number(getComputedStyle(path).opacity) > 0.8,
          );
        })
        .map((group) => group.getAttribute('data-reaction'));
    });
    expect(active).toEqual([colour]);
  }
  await gift.getByRole('button', { name: 'Wrap it again' }).tap();
  await expect(gift).toHaveAttribute('data-phase', 'closed');
  await expect(gift.locator('[data-reaction="blue"] path').first()).toHaveCSS('opacity', '0');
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
    await page.getByRole('button', { name: 'Menu', exact: true }).tap();
    await page.getByRole('navigation', { name: 'Home navigation' }).getByText('Saved').tap();
    await expect(page).toHaveURL(/\/saved$/);
    await expect(page.locator('.mobile-nav [aria-current]')).toHaveText('Saved');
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
  await gift.getByRole('button', { name: 'Press blue key' }).tap();
  const note = gift.locator('[data-reaction="blue"] path').first();
  await expect(note).toHaveCSS('opacity', '1');
  await expect(note).toHaveCSS('transform', 'none');
  await expect(gift.locator('.surprise-layer--teddy')).toHaveCSS('rotate', 'none');
  await expect(note).toHaveCSS('opacity', '0');
  await gift.getByRole('button', { name: 'Wrap it again' }).tap();
  await expect(gift.locator('.parcel-object')).toBeVisible();
});
