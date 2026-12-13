import { test, expect } from '@playwright/test';

// Keep dates in India even when the shopper's browser is elsewhere.
test.use({ timezoneId: 'America/Los_Angeles' });

for (const width of [320, 390, 768, 1440]) {
  test(`share form spacing, dropdowns and calendar at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/preview/share');
    await page.evaluate(() => document.fonts.ready);
    const guidelines = page.locator('.media-guidelines');
    await expect(guidelines).not.toHaveAttribute('open');
    if (width <= 768) {
      const gap = await page.locator('.form-columns').evaluate((columns) => {
        const media = columns.querySelector('.photo-field')!.getBoundingClientRect();
        const fields = columns.querySelector('.form-fields')!.getBoundingClientRect();
        return fields.top - media.bottom;
      });
      expect(gap).toBeGreaterThanOrEqual(16);
      expect(gap).toBeLessThanOrEqual(32);
      expect(
        await page
          .locator('.media-upload-status')
          .evaluate((el) => el.getBoundingClientRect().height),
      ).toBe(0);
      expect(
        await page.locator('#media-error').evaluate((el) => el.getBoundingClientRect().height),
      ).toBe(0);
    }
    await guidelines.locator('summary').click();
    await expect(page.getByText('JPEG, PNG or WebP up to 8 MB.', { exact: false })).toBeVisible();
    await guidelines.locator('summary').click();

    const recipient = page.getByRole('combobox', { name: 'Who’s it for?', exact: true });
    await recipient.click();
    const menu = page.getByRole('listbox');
    await expect(menu).toBeVisible();
    let bounds = await menu.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(10);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width - 10);
    await page.screenshot({
      path: `.hallmark/screens/share-recipient-${width}.png`,
    });
    await page.getByRole('option', { name: 'Friend', exact: true }).click();
    await expect(recipient).toHaveText('Friend');
    await expect(page.locator('select[name="recipient"]')).toHaveValue('friend');
    await expect(recipient).toBeFocused();
    await recipient.click();
    await page.getByRole('option', { name: 'Anyone', exact: true }).click();
    await expect(page.locator('select[name="recipient"]')).toHaveValue('');

    const occasion = page.getByRole('combobox', { name: 'The occasion', exact: true });
    await occasion.click();
    await page.getByRole('option', { name: 'Birthday', exact: true }).click();
    await expect(occasion).toHaveText('Birthday');
    await expect(page.locator('select[name="occasion"]')).toHaveValue('birthday');
    await occasion.focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Escape');
    await expect(occasion).toBeFocused();

    await page.getByLabel('Price in rupees', { exact: true }).fill('450');
    const date = page.locator('input[name="price_recorded_at"]');
    const today = await date.inputValue();
    const previous = new Date(today + 'T12:00:00Z');
    previous.setUTCDate(previous.getUTCDate() - 1);
    const previousValue = previous.toISOString().slice(0, 10);
    const trigger = page.getByRole('button', { name: /Price seen on/ });
    await trigger.click();
    const calendar = page.getByRole('dialog', { name: 'Choose a date', exact: true });
    await expect(calendar).toBeVisible();
    bounds = await calendar.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(10);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width - 10);
    expect(await calendar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({
      path: `.hallmark/screens/share-calendar-${width}.png`,
    });
    await expect(calendar.locator('select')).toHaveCount(0);
    await calendar.getByRole('button', { name: 'Choose month', exact: true }).click();
    const months = calendar.getByRole('group', { name: 'Choose a month', exact: true });
    await expect(months.getByRole('button')).toHaveCount(12);
    await expect(months.locator('[aria-pressed="true"]')).toBeFocused();
    expect((await months.boundingBox())!.height).toBeLessThanOrEqual(240);
    await page.screenshot({ path: `.hallmark/screens/calendar-months-${width}.png` });
    await months.locator('[aria-pressed="true"]').click();
    await expect(date).toHaveValue(today);
    await calendar.getByRole('button', { name: 'Choose year', exact: true }).click();
    const years = calendar.getByRole('group', { name: 'Choose a year', exact: true });
    await expect(years.getByRole('button')).toHaveCount(12);
    await expect(years.locator('[aria-pressed="true"]')).toBeFocused();
    expect((await years.boundingBox())!.height).toBeLessThanOrEqual(240);
    bounds = await calendar.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(10);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width - 10);
    expect(await calendar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({ path: `.hallmark/screens/calendar-years-${width}.png` });
    await years.locator('[aria-pressed="true"]').click();
    await months.locator('[aria-pressed="true"]').click();
    await calendar.locator(`.rdp-day[data-day="${previousValue}"] button`).click();
    await expect(calendar).toHaveCount(0);
    await expect(date).toHaveValue(previousValue);
    await expect(trigger).toBeFocused();
    await trigger.click();
    await calendar.getByRole('button', { name: 'Today', exact: true }).click();
    await expect(date).toHaveValue(today);
    await trigger.click();
    const futureEnabled = await calendar.locator('.rdp-day').evaluateAll(
      (cells, today) =>
        cells.filter((cell) => {
          const button = cell.querySelector('button');
          return (cell.getAttribute('data-day') || '') > today && button && !button.disabled;
        }).length,
      today,
    );
    expect(futureEnabled).toBe(0);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    expect(errors).toEqual([]);
  });
}

test('calendar month/year controls and keyboard selection retain the chosen date on a short screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 568 });
  await page.goto('/preview/share');
  await page.getByLabel('Price in rupees', { exact: true }).fill('450');
  const trigger = page.getByRole('button', { name: /Price seen on/ });
  const date = page.locator('input[name="price_recorded_at"]');
  const calendar = page.getByRole('dialog', { name: 'Choose a date', exact: true });
  await trigger.click();
  await calendar.getByRole('button', { name: 'Choose year', exact: true }).click();
  const years = calendar.getByRole('group', { name: 'Choose a year', exact: true });
  for (
    let step = 0;
    step < 12 && !(await years.getByRole('button', { name: '2000', exact: true }).count());
    step++
  ) {
    await calendar.getByRole('button', { name: 'Previous 12 years', exact: true }).click();
  }
  await years.getByRole('button', { name: '2000', exact: true }).click();
  await calendar
    .getByRole('group', { name: 'Choose a month', exact: true })
    .getByRole('button', { name: 'December', exact: true })
    .click();
  await calendar.locator('.rdp-day[data-day="2000-12-25"] button').click();
  await expect(date).toHaveValue('2000-12-25');
  await trigger.click();
  const selected = calendar.locator('.rdp-day[data-day="2000-12-25"] button');
  await selected.focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(date).toHaveValue('2000-12-24');
  await expect(trigger).toBeFocused();
  await trigger.click();
  const bounds = await calendar.boundingBox();
  expect(bounds!.y).toBeGreaterThanOrEqual(10);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(568 - 10);
  await calendar.getByRole('button', { name: 'Choose year', exact: true }).click();
  await calendar.getByRole('button', { name: 'Previous 12 years', exact: true }).click();
  await calendar.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(date).toHaveValue('2000-12-24');
});
