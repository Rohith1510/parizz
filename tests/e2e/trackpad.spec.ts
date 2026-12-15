import { test, expect } from '@playwright/test';

test('slow pixel scrolling carries the hero, gift and footer without restarting their motion', async ({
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
  const footer = page.locator('.hum-scenery--footer');
  for (const [scene, direction] of [
    [hero, 1],
    [footer, -1],
  ] as const) {
    if (direction < 0)
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(scene).toHaveAttribute('data-motion', 'running');
    const soil = scene.locator('.hum-soil--mint, .hum-soil--green');
    const edgePositions = () =>
      soil.evaluateAll((layers) =>
        layers.map((layer) => layer.getBoundingClientRect().top + scrollY),
      );
    const restingEdges = await edgePositions();
    const activity = await scene.evaluateHandle((element) => {
      const changes: MutationRecord[] = [];
      const observer = new MutationObserver((records) => changes.push(...records));
      observer.observe(element, { attributes: true, attributeFilter: ['data-motion'] });
      return { changes, observer, animations: element.getAnimations({ subtree: true }) };
    });
    let position = await page.evaluate(() => scrollY);
    // A hesitant trackpad gesture includes gaps longer than the former 180 ms idle timer.
    for (const pixels of [2, 4, 3, 2]) {
      await page.mouse.wheel(0, direction * pixels);
      position += direction * pixels;
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(position);
      await page.waitForTimeout(220);
      expect(await edgePositions()).toEqual(restingEdges);
    }
    expect(
      await activity.evaluate(({ changes, observer, animations }) => {
        observer.disconnect();
        return {
          changes: changes.length,
          running: animations.length > 0 && animations.every((a) => a.playState === 'running'),
        };
      }),
    ).toEqual({ changes: 0, running: true });
    await activity.dispose();
    if (direction > 0)
      expect(
        await parcel.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42),
      ).toBeLessThan(-10);
  }
});

test('scrolling during gift opening and rewrapping preserves keyboard focus', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Open your surprise gift' });
  await trigger.click();
  await page.mouse.wheel(0, 8);
  const reset = page.getByRole('button', { name: 'Wrap it again' });
  await expect(reset).toBeFocused();
  await reset.click();
  await page.mouse.wheel(0, -8);
  await expect(trigger).toBeFocused();
});
