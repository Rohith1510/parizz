import { expect, test } from '@playwright/test';

const set = '/preview/d0000000-0000-4000-8000-000000000002';

test('main photo arrows loop, change direction and stay in sync with thumbnails', async ({
  page,
}) => {
  await page.goto(set);
  const gallery = page.locator('.gift-gallery');
  const next = gallery.getByRole('button', { name: 'Next media' });
  const previous = gallery.getByRole('button', { name: 'Previous media' });
  const photo = gallery.locator('.gallery-frame img:not([alt=""])');
  await expect(photo).toHaveAttribute('data-ready', 'true');
  await previous.click();
  await expect(photo).toHaveAttribute('data-enter', '-1');
  await expect(photo).toHaveCSS('opacity', '1');
  await expect(photo).toHaveAttribute('src', /plant/);
  await expect(gallery.locator('.gallery-position')).toHaveText('Photo 3 of 3');
  await expect(gallery.getByRole('button', { name: 'View photo 3 of 3' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await next.click();
  await expect(photo).toHaveAttribute('data-enter', '1');
  await expect(photo).toHaveCSS('animation-name', 'photo-arrive');
  await expect(photo).toHaveCSS('opacity', '1');
  await expect(photo).toHaveAttribute('src', /notebook/);
  await next.press('ArrowRight');
  await expect(photo).toHaveAttribute('src', /cup/);
  await expect(photo).toHaveCSS('opacity', '1');
  await next.press('ArrowLeft');
  await expect(photo).toHaveAttribute('src', /notebook/);
  await gallery.getByRole('button', { name: 'View photo 2 of 3' }).click();
  await expect(gallery.locator('.gallery-position')).toHaveText('Photo 2 of 3');
  await page.goto('/preview/d0000000-0000-4000-8000-000000000003');
  await expect(page.locator('.detail-photo:visible')).toBeVisible();
  await expect(page.locator('.gallery-arrow:visible')).toHaveCount(0);
});

test('a horizontal swipe changes photos and vertical scrolling does not', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(set);
  const frame = page.locator('.gallery-frame');
  const swipe = async (dx: number, dy: number) => {
    await frame.dispatchEvent('touchstart', {
      touches: [{ identifier: 1, clientX: 180, clientY: 420 }],
    });
    await frame.dispatchEvent('touchend', {
      changedTouches: [{ identifier: 1, clientX: 180 + dx, clientY: 420 + dy }],
    });
  };
  await expect(frame.locator('img')).toHaveAttribute('data-ready', 'true');
  await swipe(-120, 3);
  await expect(page.locator('.gallery-position')).toHaveText('Photo 2 of 3');
  await expect(frame.locator('img[data-enter]')).toHaveCSS('animation-name', 'none');
  await swipe(48, 120);
  await expect(page.locator('.gallery-position')).toHaveText('Photo 2 of 3');
  await swipe(120, 3);
  await expect(page.locator('.gallery-position')).toHaveText('Photo 1 of 3');
});

test('the four steps and their links fit the screen with or without animation', async ({
  page,
}) => {
  await page.goto('/about');
  const guide = page.locator('.about-page');
  await expect(guide.getByRole('heading', { level: 1 })).toHaveText('How Parizz works');
  await expect(guide.getByRole('listitem')).toHaveCount(4);
  await expect(guide.getByRole('link', { name: 'Browse gifts' })).toHaveAttribute(
    'href',
    '/discover',
  );
  await expect(guide.getByRole('link', { name: 'Share a find' })).toHaveAttribute('href', '/share');
  await expect(guide.locator('.sketch-lid')).toHaveCSS('animation-name', 'open-lid');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(guide.locator('.sketch-lid')).toHaveCSS('animation-name', 'none');
  await guide.locator('summary').click();
  await expect(guide.getByText('I made this', { exact: true })).toBeVisible();
  for (const width of [320, 390, 768, 900, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    const title = (await guide.locator('h1').boundingBox())!;
    expect(Math.abs(title.x + title.width / 2 - width / 2)).toBeLessThan(2);
  }
});
