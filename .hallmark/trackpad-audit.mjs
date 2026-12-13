import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

const label = process.argv[2];
if (!/^[a-z0-9-]+$/.test(label || '')) throw new Error('Supply a report label.');
const base = process.env.PARIZZ_TEST_URL || 'http://localhost:3100';
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
});
const results = [];
try {
  for (const [width, height, dpr] of [
    [1440, 900, 2],
    [1366, 768, 1],
  ]) {
    for (const variant of process.argv.includes('--isolate')
      ? ['normal', 'no-texture']
      : ['normal', 'normal-repeat']) {
      const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: dpr,
      });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send('Performance.enable');
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      await page.locator('.hum-scenery--hero[data-motion="running"]').waitFor();
      if (variant === 'no-texture')
        await page.addStyleTag({ content: ':root{--grain:none!important;--fibre:none!important}' });
      const distance = await page.evaluate(
        () => document.documentElement.scrollHeight - innerHeight,
      );
      const metrics = async () =>
        Object.fromEntries(
          (await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]),
        );
      await page.evaluate(() => {
        const frames = [],
          input = [],
          states = [];
        let last,
          running = true,
          maxY = scrollY;
        const tick = (now) => {
          if (!running) return;
          if (last) frames.push(now - last);
          last = now;
          maxY = Math.max(maxY, scrollY);
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        const wheel = (event) => input.push(Math.max(0, performance.now() - event.timeStamp));
        window.addEventListener('wheel', wheel, { passive: true });
        const root = document.querySelector('.hum-scenery--hero');
        const observer = new MutationObserver(() => states.push(root.dataset.motion));
        observer.observe(root, { attributes: true, attributeFilter: ['data-motion'] });
        window.__finishPadAudit = () => {
          running = false;
          window.removeEventListener('wheel', wheel);
          observer.disconnect();
          return { frames, input, maxY, states };
        };
      });
      const before = await metrics();
      // Pointer over the gift, then small native wheel deltas through the whole page.
      await page.getByRole('button', { name: 'Open your surprise gift' }).hover();
      for (const direction of [1, -1])
        for (let step = 0; step < 64; step++) {
          await page.mouse.wheel(0, (direction * (distance + 100)) / 64);
          await delay(12);
        }
      await delay(220);
      const sample = await page.evaluate(() => window.__finishPadAudit());
      const after = await metrics();
      const percentile = (values, p) =>
        values.sort((a, b) => a - b)[Math.floor(values.length * p)] || 0;
      const result = {
        width,
        height,
        dpr,
        variant,
        distance,
        maxScroll: sample.maxY,
        p95FrameMs: Number(percentile(sample.frames, 0.95).toFixed(2)),
        maxFrameMs: Math.max(...sample.frames),
        framesOver33ms: sample.frames.filter((x) => x > 33.5).length,
        p95WheelDeliveryMs: Number(percentile(sample.input, 0.95).toFixed(2)),
        motionTransitions: sample.states.length,
        taskMs: Math.round((after.TaskDuration - before.TaskDuration) * 1000),
        styleMs: Math.round((after.RecalcStyleDuration - before.RecalcStyleDuration) * 1000),
      };
      results.push(result);
      console.log(JSON.stringify(result));
      await context.close();
    }
  }
} finally {
  await browser.close();
}
await writeFile(
  `.hallmark/trackpad-${label}.json`,
  JSON.stringify(
    {
      method:
        'Cold browser contexts, native pixel-wheel bursts with the pointer initially over the gift; synthetic input is not a hardware-trackpad latency measurement.',
      results,
    },
    null,
    2,
  ),
);
