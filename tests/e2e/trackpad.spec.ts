import { test, expect } from '@playwright/test';

test('small wheel inputs form one gesture without restarting scenery or gift hover', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const hero = page.locator('.hum-scenery--hero');
  const parcel = page.locator('.parcel-object');
  const trigger = page.getByRole('button', { name: 'Open your surprise gift' });
  await expect(hero).toHaveAttribute('data-motion', 'running');
  await trigger.hover();
  await expect
    .poll(() => parcel.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42))
    .toBeLessThan(-10);
  await hero.evaluate((element) => {
    window.addEventListener(
      'scroll',
      () => {
        // A burst of end notifications must not end an active input gesture.
        for (let pulse = 0; pulse < 16; pulse++) window.dispatchEvent(new Event('scrollend'));
        element.setAttribute('data-after-trackpad-end', element.getAttribute('data-motion')!);
      },
      { once: true, passive: true },
    );
  });
  await page.mouse.wheel(0, 8);
  await expect(hero).toHaveAttribute('data-after-trackpad-end', 'scrolling');
  await expect
    .poll(() =>
      parcel.evaluate((el) => Math.abs(new DOMMatrix(getComputedStyle(el).transform).m42)),
    )
    .toBeLessThan(0.1);
  await expect(hero).toHaveAttribute('data-motion', 'running');
  await trigger.click();
  await page.mouse.wheel(0, 8);
  const reset = page.getByRole('button', { name: 'Wrap it again' });
  await expect(reset).toBeFocused();
  await reset.click();
  await page.mouse.wheel(0, -8);
  await expect(trigger).toBeFocused();
});
