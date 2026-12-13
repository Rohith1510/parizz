import { test, expect, type Locator } from '@playwright/test';

async function expectMenuFits(menu: Locator, width: number, height: number) {
  await expect(menu).toBeVisible();
  const bounds = (await menu.boundingBox())!;
  expect(bounds.x).toBeGreaterThanOrEqual(10);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(width - 10);
  expect(bounds.y).toBeGreaterThanOrEqual(10);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(height - 10);
  expect(bounds.height).toBeLessThanOrEqual(322);
  expect(await menu.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
}

for (const width of [320, 390, 768, 1440]) {
  test(`personal filters use bounded paper menus and preserve URL navigation at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/discover?budget=1000');
    if (width <= 600)
      await page.getByRole('button', { name: 'Make it personal', exact: true }).click();
    for (const [title, choice] of [
      ['Who’s it for?', 'Friend'],
      ['Their interests', 'Tech & games'],
      ['The occasion', 'Birthday'],
    ]) {
      const trigger = page.getByRole('combobox', { name: title, exact: true });
      await trigger.click();
      const menu = page.getByRole('listbox');
      await expectMenuFits(menu, width, 844);
      if (title === 'Their interests')
        await page.screenshot({ path: `.hallmark/screens/discover-menu-${width}.png` });
      await page.getByRole('option', { name: choice, exact: true }).click();
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveText(choice);
    }
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect(page).toHaveURL(/recipient=friend/, { timeout: 15000 });
    await expect(page).toHaveURL(/interest=tech-games/);
    await expect(page).toHaveURL(/occasion=birthday/);
    await expect(page).toHaveURL(/budget=1000/);
    await page.getByRole('link', { name: 'Remove interest filter' }).click();
    await expect(page).not.toHaveURL(/interest=tech-games/);
    await page.goBack();
    await expect(page).toHaveURL(/interest=tech-games/);
    const interests = page.getByRole('combobox', { name: 'Their interests', exact: true });
    if (!(await interests.isVisible()))
      await page.getByRole('button', { name: 'Make it personal', exact: true }).click();
    await expect(interests).toHaveText('Tech & games');
    await interests.focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Escape');
    await expect(interests).toBeFocused();
    await interests.click();
    await page.getByRole('option', { name: 'Their interests', exact: true }).click();
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect(page).not.toHaveURL(/interest=tech-games/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}

for (const width of [320, 390, 768, 1440]) {
  test(`gift report menu fits at ${width}px without submitting a report`, async ({ page }) => {
    await page.goto('/discover');
    const link = page.locator('a[href^="/gifts/"]').first();
    test.skip(
      !(await link.count()),
      'A published gift is needed to inspect the live report control.',
    );
    const href = (await link.getAttribute('href'))!;
    await page.setViewportSize({ width, height: 844 });
    await page.goto(href);
    await page.getByText('Report a problem with this find', { exact: true }).click();
    const trigger = page.getByRole('combobox', { name: 'What needs a look?', exact: true });
    await trigger.click();
    await expectMenuFits(page.getByRole('listbox'), width, 844);
    const hasSourceLink = await page.locator('.detail-actions a[href^="/go/"]').count();
    await expect(page.getByRole('option')).toHaveCount(hasSourceLink ? 4 : 3);
    await page.screenshot({ path: `.hallmark/screens/report-menu-${width}.png` });
    await page.getByRole('option', { name: 'Undisclosed promotion', exact: true }).click();
    await expect(trigger).toHaveText('Undisclosed promotion');
    await expect(trigger).toBeFocused();
    await expect(page.locator('select[name="report-reason"]')).toHaveValue('undisclosed-promotion');
  });
}
