import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('the shared picker accepts phone and desktop video names without losing form input', async ({
  page,
}) => {
  await page.goto('/preview/share');
  await page.getByLabel('What did you find?').fill('A title worth keeping');
  const media = page.getByLabel('Photos and video', { exact: true });
  // This checks picker classification only; real container/codec conversion is covered server-side.
  const buffer = await readFile('tests/fixtures/flower.mp4');
  for (const [name, mimeType] of [
    ['phone.MOV', 'video/quicktime'],
    ['desktop.webm', 'video/webm'],
    ['clip.mkv', ''],
  ]) {
    await media.setInputFiles({ name, mimeType, buffer });
    await expect(page.getByRole('button', { name: 'Remove video', exact: true })).toBeVisible();
    await expect(page.getByLabel('Your uploaded video')).toBeVisible();
    await expect(page.getByLabel('What did you find?')).toHaveValue('A title worth keeping');
    await expect(page.locator('#media-error')).toBeEmpty();
    await page.getByRole('button', { name: 'Remove video', exact: true }).click();
  }
});

for (const width of [320, 390, 768, 1440]) {
  test(`multiple photos, cover selection and short-video attachments at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const uploads: string[] = [];
    page.on('request', (request) => {
      if (/\/api\/(photos|videos)/.test(request.url())) uploads.push(request.url());
    });
    await page.goto('/preview/share');
    await page.getByLabel('What did you find?').fill('A thoughtful find');
    const media = page.getByLabel('Photos and video', { exact: true });
    await expect(page.locator('input[type=file]')).toHaveCount(1);
    await expect(media).toHaveAttribute('multiple', '');
    await expect(media).toHaveAttribute('accept', /image\/jpeg.*video\/\*/);
    const chooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Add photos or video', exact: true }).click();
    const chooser = await chooserPromise;
    await chooser.setFiles([
      'public/photos/cup.webp',
      'tests/fixtures/flower.mp4',
      'public/photos/notebook.webp',
    ]);
    await expect(page.getByText('2 of 5 photos · 1 of 1 video', { exact: true })).toBeVisible();
    await expect(
      page.getByText('Preview only: files stay in your browser.', { exact: true }),
    ).toBeVisible();
    const thumbnails = page.getByRole('list', { name: 'Your attachments' });
    await expect(thumbnails.getByRole('listitem')).toHaveCount(3);
    await expect(thumbnails.getByLabel('Your uploaded video')).toBeVisible();
    const thumb = thumbnails.getByRole('listitem').first().locator('.media-thumb');
    const remove = thumb.getByRole('button', { name: 'Remove photo 1', exact: true });
    const imageBounds = (await thumb.boundingBox())!;
    const removeBounds = (await remove.boundingBox())!;
    expect(removeBounds.width).toBeGreaterThanOrEqual(44);
    expect(removeBounds.height).toBeGreaterThanOrEqual(44);
    expect(removeBounds.y - imageBounds.y).toBeCloseTo(2, 0);
    expect(imageBounds.x + imageBounds.width - removeBounds.x - removeBounds.width).toBeCloseTo(
      2,
      0,
    );
    await expect(remove).toHaveText('');
    const originalCover = await page.getByAltText('Your cover photograph').getAttribute('src');
    await page.getByRole('button', { name: 'Make cover', exact: true }).click();
    await expect(page.getByAltText('Your cover photograph')).not.toHaveAttribute(
      'src',
      originalCover!,
    );
    await expect(thumbnails.getByRole('button', { name: 'Cover', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(thumbnails.getByRole('button', { name: 'Cover', exact: true })).toBeFocused();
    await expect(page.getByRole('button', { name: 'Remove video', exact: true })).toBeVisible();
    await expect(page.getByText('Preview gallery', { exact: true })).toHaveCount(0);
    await expect(thumbnails.getByLabel('Your uploaded video')).not.toHaveAttribute('controls');
    await expect(thumbnails.getByLabel('Your uploaded video')).toHaveAttribute('playsinline', '');
    const coverPreview = page.getByRole('button', { name: 'Preview cover photo', exact: true });
    const fieldBefore = await page.getByLabel('What did you find?').boundingBox();
    await coverPreview.click();
    const viewer = page.getByRole('dialog', { name: 'Your media' });
    await expect(viewer).toBeVisible();
    await expect(viewer.getByRole('button', { name: 'Close media preview' })).toBeFocused();
    await expect(viewer.getByAltText('Your photo 1')).toBeVisible();
    await viewer.getByRole('button', { name: 'Next attachment' }).click();
    await expect(viewer.getByAltText('Your photo 2')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    const player = viewer.getByLabel('Your video preview');
    await expect(player).toBeVisible();
    await expect(player).not.toHaveAttribute('controls');
    await viewer.getByRole('button', { name: 'Play video', exact: true }).click();
    await expect(viewer.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    await viewer.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect.poll(() => player.evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);
    await viewer.getByRole('slider', { name: 'Video position' }).fill('2');
    await expect
      .poll(() => player.evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeCloseTo(2, 0);
    await viewer.getByRole('button', { name: 'Mute video' }).click();
    await expect(viewer.getByRole('button', { name: 'Unmute video' })).toBeVisible();
    const bounds = (await viewer.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(900);
    await page.screenshot({ path: `.hallmark/screens/media-viewer-video-${width}.png` });
    await viewer.getByRole('button', { name: 'Play', exact: true }).click();
    const detachedPlayer = await player.elementHandle();
    await page.keyboard.press('Escape');
    await expect(viewer).toHaveCount(0);
    expect(await detachedPlayer!.evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);
    await expect(coverPreview).toBeFocused();
    await expect(page.getByLabel('What did you find?')).toHaveValue('A thoughtful find');
    const fieldAfter = await page.getByLabel('What did you find?').boundingBox();
    expect(fieldAfter!.height).toBeCloseTo(fieldBefore!.height, 0);
    await page.getByRole('button', { name: 'Preview photo 2', exact: true }).click();
    await expect(viewer.getByAltText('Your photo 2')).toBeVisible();
    await page.screenshot({ path: `.hallmark/screens/media-viewer-photo-${width}.png` });
    await viewer.getByRole('button', { name: 'Close media preview' }).click();
    await expect(page.getByRole('button', { name: 'Preview photo 2', exact: true })).toBeFocused();
    await page.getByRole('button', { name: 'Preview your video', exact: true }).click();
    await expect(viewer.getByLabel('Your video preview')).toBeVisible();
    await page.mouse.click(2, 2);
    await expect(viewer).toHaveCount(0);
    await page.screenshot({ path: `.hallmark/screens/media-unified-${width}.png`, fullPage: true });
    await page.getByRole('button', { name: 'Remove photo 2', exact: true }).click();
    await expect(page.getByText('1 of 5 photos · 1 of 1 video', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Remove video', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Add photos or video', exact: true }),
    ).toBeEnabled();
    await expect(page.getByLabel('What did you find?')).toHaveValue('A thoughtful find');
    expect(uploads).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: `.hallmark/screens/media-form-${width}.png`, fullPage: true });
  });
}

test('media errors preserve the form, reject excess photos and disallow unauthenticated upload', async ({
  page,
  request,
  baseURL,
}) => {
  await page.goto('/preview/share');
  await page.getByLabel('What did you find?').fill('A title to keep');
  const photos = page.getByLabel('Photos and video', { exact: true });
  await photos.setInputFiles(
    Array.from({ length: 6 }, (_, i) => ({
      name: `photo-${i}.webp`,
      mimeType: 'image/webp',
      buffer: Buffer.from('not really a photo'),
    })),
  );
  await expect(page.getByRole('alert').filter({ hasText: '5 photos' })).toBeVisible();
  await photos.setInputFiles({
    name: 'wrong.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('wrong'),
  });
  await expect(page.getByRole('alert').filter({ hasText: 'or a video' })).toBeVisible();
  await expect(page.getByLabel('What did you find?')).toHaveValue('A title to keep');
  const result = await request.post('/api/videos', {
    headers: { Origin: baseURL! },
    data: { action: 'prepare', bytes: 100, type: 'video/mp4' },
  });
  expect(result.status()).toBe(401);
});

test('an unreadable local preview retains the attachment and fits a short mobile screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 568 });
  await page.goto('/preview/share');
  await page.getByLabel('What did you find?').fill('Keep my story');
  await page.getByLabel('Photos and video', { exact: true }).setInputFiles({
    name: 'unreadable.mov',
    mimeType: 'video/quicktime',
    buffer: Buffer.from('invalid preview bytes'),
  });
  const trigger = page.getByRole('button', { name: 'Preview your video', exact: true });
  await trigger.click();
  const viewer = page.getByRole('dialog', { name: 'Your media' });
  await expect(viewer.getByRole('alert')).toHaveText(
    'This video cannot play here. Your attachment is still saved.',
  );
  await expect(viewer.getByRole('button', { name: 'Play', exact: true })).toBeDisabled();
  const bounds = (await viewer.boundingBox())!;
  expect(bounds.y).toBeGreaterThanOrEqual(0);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(568);
  await viewer.getByRole('button', { name: 'Close media preview' }).click();
  await expect(trigger).toBeFocused();
  await expect(page.getByRole('button', { name: 'Remove video', exact: true })).toBeVisible();
  await expect(page.getByLabel('What did you find?')).toHaveValue('Keep my story');
});

test('required labels use stars and optional fields have no Optional label or star', async ({
  page,
}) => {
  await page.goto('/preview/share');
  await expect(page.getByText('Optional', { exact: true })).toHaveCount(0);
  for (const id of ['title', 'source_name', 'sharing-disclosure']) {
    await expect(page.locator(`label[for="${id}"] .required-mark`)).toHaveText('*');
  }
  await expect(page.locator('#title')).toHaveAttribute('required', '');
  await expect(page.locator('#source_name')).toHaveAttribute('required', '');
  await expect(page.locator('#price_recorded_at')).toHaveCount(0);
  await page.getByLabel('Price in rupees', { exact: true }).fill('450');
  await expect(page.locator('label[for="price_recorded_at"] .required-mark')).toHaveText('*');
  await expect(page.locator('label[for="media"] .required-mark')).toHaveText('*');
  await expect(page.locator('.interests-field legend .required-mark')).toHaveText('*');
  await expect(page.locator('input[name="interests"]')).toHaveCount(9);
  for (const id of ['price', 'source_url', 'description', 'recipient', 'occasion']) {
    await expect(page.locator(`label[for="${id}"] .required-mark`)).toHaveCount(0);
    await expect(page.locator(`#${id}`)).not.toHaveAttribute('required');
  }
  await expect(page.getByLabel('Price in rupees', { exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'I gifted this', exact: true }).check();
  await expect(
    page.getByRole('group', { name: 'How did they react?' }).locator('.required-mark'),
  ).toHaveCount(0);
  const disclosure = page.getByRole('combobox', { name: 'Commercial disclosure' });
  await expect(disclosure).toHaveAttribute('aria-required', 'true');
  await expect(disclosure).toHaveText('Choose a disclosure');
  await page.getByLabel('What did you find?').fill('A thoughtful gift');
  await page.getByLabel('Shop, maker or place name').fill('Little Clay Studio');
  await page
    .getByLabel('Photos and video', { exact: true })
    .setInputFiles('public/photos/cup.webp');
  await page.getByRole('checkbox', { name: 'Home & living', exact: true }).check();
  const submit = page.getByRole('button', { name: 'Preview publishing' });
  await submit.click();
  await expect(page.getByText('Choose a commercial disclosure before sharing.')).toBeVisible();
  await expect(disclosure).toBeFocused();
  await disclosure.click();
  await page.getByRole('option', { name: 'No commercial relationship', exact: true }).click();
  await expect(disclosure).toHaveText('No commercial relationship');
  await submit.click();
  await expect(
    page.getByText('This is a form preview. Sign in to publish a real find.'),
  ).toBeVisible();
  await disclosure.click();
  await page.getByRole('option', { name: 'Affiliate commission', exact: true }).click();
  await expect(disclosure).toHaveText('Affiliate commission');
  await expect(page.locator('#commercial_disclosure')).toHaveCount(0);
  await disclosure.click();
  await page.getByRole('option', { name: 'Other or multiple relationships' }).click();
  await expect(page.locator('label[for="commercial_disclosure"] .required-mark')).toHaveText('*');
});

test('the shared picker enforces video limits and stays available until both limits are reached', async ({
  page,
}) => {
  await page.goto('/preview/share');
  const media = page.getByLabel('Photos and video', { exact: true });
  const add = page.getByRole('button', { name: 'Add photos or video', exact: true });
  await media.setInputFiles(['tests/fixtures/flower.mp4', 'tests/fixtures/flower.mp4']);
  await expect(page.getByRole('alert').filter({ hasText: 'Choose just one video.' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Your attachments' })).toHaveCount(0);
  await media.setInputFiles(Array.from({ length: 5 }, () => 'public/photos/cup.webp'));
  await expect(page.getByText('5 of 5 photos · 0 of 1 video', { exact: true })).toBeVisible();
  await expect(add).toBeEnabled();
  await media.setInputFiles('tests/fixtures/flower.mp4');
  const attachments = page.getByRole('list', { name: 'Your attachments' });
  await expect(attachments.getByRole('listitem')).toHaveCount(3);
  const expand = page.getByRole('button', { name: 'Show all 6', exact: true });
  await expect(expand).toHaveAttribute('aria-expanded', 'false');
  await expand.click();
  await expect(attachments.getByRole('listitem')).toHaveCount(6);
  await expect(page.getByRole('button', { name: 'Show fewer', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await page.getByRole('button', { name: 'Show fewer', exact: true }).click();
  await expect(attachments.getByRole('listitem')).toHaveCount(3);
  await expect(page.getByText('5 of 5 photos · 1 of 1 video', { exact: true })).toBeVisible();
  await expand.click();
  await expect(add).toBeDisabled();
  await page.getByRole('button', { name: 'Remove photo 5', exact: true }).click();
  await expect(add).toBeEnabled();
  await media.setInputFiles('tests/fixtures/flower.mp4');
  await expect(
    page.getByRole('alert').filter({ hasText: 'Remove your current video' }),
  ).toBeVisible();
  await expect(page.getByText('4 of 5 photos · 1 of 1 video', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Remove video', exact: true }).click();
  await media.setInputFiles('tests/fixtures/flower.mp4');
  await expect(page.getByText('4 of 5 photos · 1 of 1 video', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Remove your current video' }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Remove photo 4', exact: true }).click();
  await page.getByRole('button', { name: 'Remove video', exact: true }).click();
  await expect(attachments.getByRole('listitem')).toHaveCount(3);
  await expect(page.locator('.media-expand')).toHaveCount(0);
});
