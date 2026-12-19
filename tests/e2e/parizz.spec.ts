import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const widths = [390, 768, 1440];
for (const width of widths) {
  test(`discovery, preview, detail, form and account at ${width}px`, async ({ page }) => {
    await mkdir('.hallmark/screens', { recursive: true });
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    for (const [route, name] of [
      ['/', 'home'],
      ['/discover', 'discovery'],
      ['/preview', 'preview'],
      ['/preview/d0000000-0000-4000-8000-000000000001', 'detail'],
      ['/preview/share', 'share'],
      ['/sign-in', 'sign-in'],
      ['/saved', 'saved'],
      ['/finder', 'finder'],
    ]) {
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      await page.locator('h1').waitFor();
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('body')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      const loaded = await page
        .locator('img')
        .evaluateAll((imgs) =>
          imgs.every(
            (img) =>
              (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0,
          ),
        );
      expect(loaded).toBe(true);
      await page.screenshot({ path: `.hallmark/screens/${name}-${width}.png`, fullPage: true });
    }
    expect(errors).toEqual([]);
  });
}
test('anonymous browsing uses URL filters and browser navigation', async ({ page }) => {
  await page.goto('/discover?budget=600');
  await page.getByRole('slider', { name: 'Maximum price' }).press('ArrowLeft');
  await expect(page).toHaveURL(/budget=500/, { timeout: 15000 });
  await page.getByRole('slider', { name: 'Minimum price' }).press('ArrowRight');
  await expect(page).toHaveURL(/minPrice=100.*budget=500/);
  await expect(page.getByRole('heading', { name: 'Your kind of finds', level: 2 })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Gifts worth finding' })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Who’s it for?', exact: true }).click();
  await page.getByRole('option', { name: 'Colleague', exact: true }).click();
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page).toHaveURL(/recipient=colleague/, { timeout: 15000 });
  await expect(page).toHaveURL(/minPrice=100.*budget=500/);
  await page.getByRole('link', { name: 'Clear filters', exact: true }).click();
  await expect(page).toHaveURL('/discover');
  await page.goBack();
  await expect(page).toHaveURL(/recipient=colleague/);
});
test('guided finder applies actual filters and lets shoppers edit them', async ({ page }) => {
  await page.goto('/finder');
  await page.getByRole('radio', { name: 'Colleague', exact: true }).check();
  await page.getByRole('button', { name: 'Next question' }).click();
  await page.getByRole('radio', { name: 'Food & drink', exact: true }).check();
  await page.getByRole('button', { name: 'Next question' }).click();
  await page.getByRole('radio', { name: 'Under ₹1,000', exact: true }).check();
  await page.getByRole('button', { name: 'Find their gift' }).click();
  await expect(page).toHaveURL(/recipient=colleague/);
  await expect(page).toHaveURL(/interest=food-drink/);
  await expect(page).toHaveURL(/budget=1000/);
  await expect(
    page.getByRole('heading', { name: 'A few things that feel like them.' }),
  ).toBeVisible();
  await page.getByRole('combobox', { name: 'Their interests', exact: true }).click();
  await page.getByRole('option', { name: 'Books & creativity', exact: true }).click();
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page).toHaveURL(/interest=books-creativity/);
});
test('publishing and admin require sign-in while preserving destination', async ({ page }) => {
  await page.goto('/share');
  await expect(page).toHaveURL(/sign-in\?next=%2Fshare/);
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  await page.goto('/admin');
  await expect(page).toHaveURL(/sign-in\?next=%2Fadmin/);
  await page.goto('/account');
  await expect(page).toHaveURL(/sign-in\?next=%2Faccount/);
});
test('contribution types ask reaction only for gifted and identify makers', async ({ page }) => {
  await page.goto('/preview/share');
  const reactions = page.getByRole('group', { name: 'How did they react?' });
  await expect(reactions).toHaveCount(0);
  await page.getByRole('radio', { name: 'I gifted this', exact: true }).check();
  await expect(reactions.getByRole('button')).toHaveCount(5);
  const loved = reactions.getByRole('button', { name: 'Loved it', exact: true });
  const surprised = reactions.getByRole('button', { name: 'Surprised', exact: true });
  await loved.click();
  await expect(loved).toHaveAttribute('aria-pressed', 'true');
  await surprised.click();
  await expect(loved).toHaveAttribute('aria-pressed', 'false');
  await expect(surprised).toHaveAttribute('aria-pressed', 'true');
  await surprised.press('Space');
  await expect(surprised).toHaveAttribute('aria-pressed', 'false');
  await page.getByLabel('What did you give?').fill('A thoughtful gift');
  await page.getByRole('radio', { name: 'I made this', exact: true }).check();
  await expect(reactions).toHaveCount(0);
  await expect(page.getByText('Your post will clearly say you’re the maker.')).toBeVisible();
  await expect(page.getByLabel('What did you make?')).toHaveValue('A thoughtful gift');
});
test('invalid upload is rejected and form input remains available', async ({ page }) => {
  await page.goto('/preview/share');
  await page.getByLabel('What did you find?').fill('My original title');
  await page.getByLabel('Photos and video', { exact: true }).setInputFiles({
    name: 'script.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg/>'),
  });
  await expect(page.getByText('Choose JPEG, PNG or WebP photos, or a video.')).toBeVisible();
  await expect(page.getByLabel('What did you find?')).toHaveValue('My original title');
});
test('seller links show local logos and fill only fields the contributor has not edited', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/preview/share');
  const link = page.getByLabel('Product, website or Maps link');
  const title = page.getByLabel('What did you find?');
  const source = page.getByLabel('Shop, maker or place name');
  const badge = page.locator('#shop-link-brand');
  for (const [name, url] of [
    ['Flipkart', 'https://www.flipkart.com/painted-coffee-mug/p/itm123'],
    ['Amazon', 'https://amzn.in/d/abc'],
    ['Meesho', 'https://www.meesho.com/ceramic-mug/p/f63zfb'],
    ['AJIO', 'https://www.ajio.com/canvas-tote/p/123'],
    ['eBay', 'https://www.ebay.com/itm/vintage-tin/123456789012'],
    ['Etsy', 'https://www.etsy.com/listing/123/handmade-bowl'],
    ['Myntra', 'https://www.myntra.com/mugs/a-maker/floral-mug/123/buy'],
  ]) {
    await link.fill(url);
    await expect(badge).toHaveText(name);
    await expect(source).toHaveValue(name);
    await expect
      .poll(() => badge.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }
  await expect(title).toHaveValue('Floral mug');
  await expect(page.getByLabel('Price in rupees')).toHaveValue('');
  await link.fill('https://maps.app.goo.gl/example');
  await expect(badge).toHaveText('Google Maps');
  await expect(source).toHaveValue('');
  await expect(title).toHaveValue('');
  await link.fill('https://flipkart.com.fake.example/painted-coffee-mug/p/itm123');
  await expect(badge).toHaveText('Independent source');
  await expect(title).toHaveValue('');
  await expect(source).toHaveValue('');
  await page.getByRole('radio', { name: 'I made this' }).check();
  const makerLink = page.getByLabel('Where can shoppers find you?');
  const creation = page.getByLabel('What did you make?');
  await expect(makerLink).not.toHaveAttribute('required');
  await makerLink.fill('https://littleclay.example/gallery');
  await expect(badge).toHaveText('Independent maker');
  await expect(badge.locator('.shop-mark--maker')).toBeVisible();
  await makerLink.fill('https://www.instagram.com/little.clay.studio/');
  await expect(badge).toHaveText('Instagram');
  await expect
    .poll(() => badge.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  const maker = page.getByLabel('Your maker or shop name');
  await expect(maker).toHaveValue('@little.clay.studio');
  await maker.fill('Little Clay Studio');
  await creation.fill('My hand painted mug');
  await makerLink.fill('https://www.flipkart.com/painted-coffee-mug/p/itm123');
  await expect(badge).toHaveText('Flipkart');
  await expect(maker).toHaveValue('Little Clay Studio');
  await expect(creation).toHaveValue('My hand painted mug');
  await expect(page.getByText('How did they react?', { exact: true })).toHaveCount(0);
  await page.getByRole('radio', { name: 'I gifted this' }).check();
  await expect(page.getByLabel('What did you give?')).toHaveValue('My hand painted mug');
  await expect(page.getByLabel('What did you pay? (₹)')).toBeVisible();
  await expect(page.getByText('How did they react?', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('preview is isolated, share link copies a stable UUID route', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/preview');
  await expect(page.getByText('Illustrative preview.', { exact: false })).toBeVisible();
  await page
    .getByRole('link', { name: 'A mug with a little more character', exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/preview\/d0000000-/);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  });
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Link copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    '/preview/d0000000-0000-4000-8000-000000000001',
  );
});
test('server endpoints reject privileged and forged requests', async ({ request }) => {
  const origin = process.env.PARIZZ_TEST_URL || 'http://localhost:3000';
  const cron = await request.post('/api/cron');
  expect(cron.status()).toBe(401);
  const photos = await request.post('/api/photos', { headers: { Origin: origin } });
  expect(photos.status()).toBe(401);

  for (const route of ['/api/voice', '/api/translations', '/api/events']) {
    const response = await request.post(route);
    expect(response.status()).toBe(404);
  }
});
test('keyboard focus is visible and form fields fit a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/preview/share');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeVisible();
  await page.getByLabel('What did you find?').focus();
  const style = await page.getByLabel('What did you find?').evaluate((el) => ({
    font: getComputedStyle(el).fontSize,
    outline: getComputedStyle(el).outlineWidth,
  }));
  expect(parseFloat(style.font)).toBeGreaterThanOrEqual(16);
  expect(parseFloat(style.outline)).toBeGreaterThanOrEqual(2);
});
test('mobile filters keep the feed in view and apply a choice immediately', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/discover?budget=2000');
  const range = page.getByRole('group', { name: 'Price range' });
  await expect(range).toBeVisible();
  const bounds = (await range.boundingBox())!;
  const feed = page.locator('#finds');
  const recipient = page.getByRole('combobox', { name: 'Recipient', exact: true });
  const more = page.getByRole('button', { name: 'More filters' });
  await expect(more).toHaveAttribute('aria-expanded', 'false');
  await expect(more).toHaveText('');
  await expect(more.locator('svg')).toBeVisible();
  expect((await more.boundingBox())!.x).toBeGreaterThanOrEqual(bounds.x + bounds.width);
  await expect(page.locator('#personal-filters')).toBeHidden();
  await expect(range).toContainText('₹0 – ₹2,000');
  await more.click();
  await expect(recipient).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const top = (await feed.boundingBox())!.y;
  expect(top).toBeLessThan(420);
  const trigger = (await recipient.boundingBox())!;
  await recipient.click();
  const menu = (await page.getByRole('listbox').boundingBox())!;
  expect(menu.y).toBeGreaterThanOrEqual(trigger.y + trigger.height);
  expect(menu.height).toBeLessThanOrEqual(230);
  expect((await feed.boundingBox())!.y).toBe(top);
  await page.getByRole('option', { name: 'Friend', exact: true }).click();
  await expect(page).toHaveURL(/recipient=friend/, { timeout: 15000 });
  await expect(page).toHaveURL(/budget=2000/);
  await expect(page.getByRole('listbox')).toBeHidden();
  await page.getByRole('button', { name: 'Fewer filters' }).click();
  await expect(recipient).toBeHidden();
  await expect(page.getByRole('link', { name: 'Remove recipient filter' })).toBeVisible();
  await page.reload();
  await expect(more).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('link', { name: 'Remove recipient filter' }).click();
  await expect(page).not.toHaveURL(/recipient=friend/, { timeout: 15000 });
  await expect(page).toHaveURL(/budget=2000/);
});
test('client navigation streams URL-dependent pages without framework errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/preview');
  await expect(
    page.getByRole('heading', { name: 'A few thoughtful possibilities.' }),
  ).toBeVisible();
  await page
    .getByRole('link', { name: 'A mug with a little more character', exact: true })
    .first()
    .click();
  await expect(
    page.getByRole('heading', { name: 'A mug with a little more character', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Discover', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: 'Discover thoughtful gifts.' })).toBeVisible();
  expect(errors).toEqual([]);
});
