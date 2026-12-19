import { test, expect, type Locator } from '@playwright/test';

for (const width of [390, 768]) {
  test(`price range previews a drag and applies it only on release at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/preview?minPrice=200&budget=1000');
    const high = page.getByRole('slider', { name: 'Maximum price' });
    const rail = page.locator('.price-rail');
    const bounds = (await high.boundingBox())!;
    const unit = (await rail.boundingBox())!.width / Number(await high.getAttribute('max'));
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - unit * 5, y, { steps: 6 });
    await expect(high).toHaveAttribute('aria-valuetext', '₹500');
    await expect(page).toHaveURL(/budget=1000/);
    await page.mouse.up();
    await expect(page).toHaveURL(/minPrice=200&budget=500/);
    await expect(high).toHaveAttribute('aria-valuetext', '₹500');
    await expect(
      page.getByRole('heading', { name: 'A quiet morning journaling set' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'A mug with a little more character' }),
    ).toHaveCount(0);
    await page.getByRole('button', { name: 'Reset price range' }).click();
    await expect(page).toHaveURL('/preview');
    await page.goBack();
    await expect(high).toHaveAttribute('aria-valuetext', '₹500');
  });
}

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

test.describe('Mobile discovery', () => {
  test.use({ viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true });

  for (const path of ['/discover', '/preview/share']) {
    test(`one tap closes a scrolled dropdown on ${path}`, async ({ page, context }) => {
      await page.goto(path);
      if (path === '/discover') await page.getByRole('button', { name: 'More filters' }).tap();
      const trigger = page.locator(path === '/discover' ? '#filter-interest' : '#recipient');
      await trigger.tap();
      const menu = page.getByRole('listbox');
      const viewport = menu.locator('.gift-select-options');
      const bounds = (await viewport.boundingBox())!;
      const triggerBounds = (await trigger.boundingBox())!;
      const cdp = await context.newCDPSession(page);
      const x = Math.round(bounds.x + bounds.width / 2);
      const y = Math.round(bounds.y + bounds.height * 0.75);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (const offset of [20, 40, 60, 80]) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x, y: y - offset }],
        });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
      await page.touchscreen.tap(
        triggerBounds.x + triggerBounds.width / 2,
        triggerBounds.y + triggerBounds.height / 2,
      );
      await expect(menu).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await expect(page).toHaveURL(path);
    });
  }

  test('touch dismissal closes the menu without selecting or tapping through', async ({ page }) => {
    await page.goto('/discover');
    const category = page.getByRole('combobox', { name: 'Category', exact: true });
    await page.getByRole('button', { name: 'More filters' }).tap();
    await expect(category).toBeVisible();
    const menu = page.getByRole('listbox');
    const trigger = (await category.boundingBox())!;
    const outside = (await page
      .getByRole('combobox', { name: 'Occasion', exact: true })
      .boundingBox())!;
    for (const target of [trigger, outside]) {
      await category.tap();
      await expect(menu).toBeVisible();
      await page.touchscreen.tap(target.x + target.width / 2, target.y + target.height / 2);
      await expect(menu).toHaveCount(0);
      await expect(category).toBeFocused();
      await expect(page).toHaveURL('/discover');
    }
  });

  test('scroll direction hides and returns usable mobile filters', async ({ page }) => {
    await page.goto('/discover');
    const bar = page.locator('.discover-toolbar');
    const category = page.getByRole('combobox', { name: 'Category', exact: true });
    const more = page.getByRole('button', { name: 'More filters' });
    await expect(more).toBeVisible();
    // Ensure a long page even when there are only a few published gifts.
    await page.addStyleTag({ content: '#finds { min-height: 2200px }' });
    const bottom = () => bar.evaluate((el) => el.getBoundingClientRect().bottom);
    await page.evaluate(() => window.scrollTo(0, 560));
    await expect.poll(bottom).toBeLessThanOrEqual(1);
    await page.evaluate(() => window.scrollTo(0, 490));
    await expect.poll(() => bar.evaluate((el) => el.getBoundingClientRect().top)).toBeCloseTo(0, 0);
    await more.tap();
    await category.tap();
    await expectMenuFits(page.getByRole('listbox'), 390, 760);
    await page.touchscreen.tap(20, 600);
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await page.evaluate(() => window.scrollTo(0, 610));
    await expect.poll(bottom).toBeLessThanOrEqual(1);
  });
});

for (const width of [320, 390, 768, 1440]) {
  test(`personal filters use bounded paper menus and preserve URL navigation at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/discover?budget=1000');
    const mobile = width <= 600;
    const more = page.getByRole('button', { name: 'More filters' });
    if (mobile) await more.click();
    else await expect(more).toBeHidden();
    for (const [title, shortTitle, choice] of [
      ['Who’s it for?', 'Recipient', 'Friend'],
      ['Their interests', 'Category', 'Tech & games'],
      ['The occasion', 'Occasion', 'Birthday'],
    ]) {
      const trigger = page.getByRole('combobox', {
        name: mobile ? shortTitle : title,
        exact: true,
      });
      await trigger.click();
      const menu = page.getByRole('listbox');
      await expectMenuFits(menu, width, 844);
      if (title === 'Their interests')
        await page.screenshot({ path: `.hallmark/screens/discover-menu-${width}.png` });
      await page.getByRole('option', { name: choice, exact: true }).click();
      await expect(trigger).toBeFocused();
      if (mobile) await expect(trigger).toHaveAccessibleDescription(choice);
      else await expect(trigger).toHaveText(choice);
    }
    if (!mobile) await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect(page).toHaveURL(/recipient=friend/, { timeout: 15000 });
    await expect(page).toHaveURL(/interest=tech-games/);
    await expect(page).toHaveURL(/occasion=birthday/);
    await expect(page).toHaveURL(/budget=1000/);
    await page.getByRole('link', { name: 'Remove interest filter' }).click();
    await expect(page).not.toHaveURL(/interest=tech-games/);
    await page.goBack();
    await expect(page).toHaveURL(/interest=tech-games/);
    const interests = page.getByRole('combobox', {
      name: mobile ? 'Category' : 'Their interests',
      exact: true,
    });
    if (mobile) await expect(interests).toHaveAccessibleDescription('Tech & games');
    else await expect(interests).toHaveText('Tech & games');
    await interests.focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Escape');
    await expect(interests).toBeFocused();
    await interests.click();
    await page
      .getByRole('option', { name: mobile ? 'Any category' : 'Their interests', exact: true })
      .click();
    if (!mobile) await page.getByRole('button', { name: 'Apply', exact: true }).click();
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
