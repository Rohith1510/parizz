import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const base = process.env.PARIZZ_TEST_URL || 'http://localhost:3100';
const label = process.argv[2] || 'baseline';
if (!/^[a-z0-9-]+$/.test(label)) throw new Error('Use a simple report label.');
const ablations = process.argv.includes('--isolate');
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
});
const results = [];
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    await page.goto(base + '/');
    await page.evaluate(() => document.fonts.ready);
    await page.getByRole('heading', { level: 1 }).waitFor();
    const distance = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const gesture = (direction) =>
      cdp.send('Input.synthesizeScrollGesture', {
        x: Math.round(width * 0.4),
        y: 450,
        yDistance: direction * distance,
        speed: 1000,
        gestureSourceType: 'mouse',
        preventFling: true,
      });
    // Warm images, fonts, and scroll tiles before measuring steady-state input.
    await gesture(-1);
    await gesture(1);
    const variants = ablations
      ? ['normal', 'no-texture', 'pause-initial-motion', 'normal-repeat']
      : ['normal', 'normal-repeat'];
    for (const variant of variants) {
      let style;
      if (variant === 'no-texture')
        style = await page.addStyleTag({
          content: ':root{--grain:none!important;--fibre:none!important}',
        });
      if (variant === 'pause-initial-motion')
        await page.evaluate(() =>
          document.getAnimations().forEach((animation) => animation.pause()),
        );
      await page.evaluate(() => {
        let last;
        let running = true;
        const gaps = [];
        const tick = (now) => {
          if (!running) return;
          if (last !== undefined) gaps.push(now - last);
          last = now;
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        window.__finishScrollAudit = () => {
          running = false;
          return gaps;
        };
      });
      const metrics = async () =>
        Object.fromEntries(
          (await cdp.send('Performance.getMetrics')).metrics.map(({ name, value }) => [
            name,
            value,
          ]),
        );
      const before = await metrics();
      const work = {};
      const collect = ({ value }) => {
        for (const event of value) {
          if (
            ['Paint', 'RasterTask', 'Layout', 'UpdateLayoutTree'].includes(event.name) &&
            event.dur
          ) {
            const stat = (work[event.name] ||= { count: 0, ms: 0 });
            stat.count++;
            stat.ms += event.dur / 1000;
          }
        }
      };
      cdp.on('Tracing.dataCollected', collect);
      await cdp.send('Tracing.start', {
        categories: 'devtools.timeline,disabled-by-default-devtools.timeline.frame',
        transferMode: 'ReportEvents',
      });
      await gesture(-1);
      await gesture(1);
      const completed = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve));
      await cdp.send('Tracing.end');
      await completed;
      cdp.off('Tracing.dataCollected', collect);
      const after = await metrics();
      const gaps = await page.evaluate(() => window.__finishScrollAudit());
      gaps.sort((a, b) => a - b);
      const result = {
        width,
        variant,
        distance,
        frames: gaps.length,
        p95ms: Number(gaps[Math.floor(gaps.length * 0.95)]?.toFixed(2)),
        over33ms: gaps.filter((gap) => gap > 33.5).length,
        taskMs: Math.round((after.TaskDuration - before.TaskDuration) * 1000),
        scriptMs: Math.round((after.ScriptDuration - before.ScriptDuration) * 1000),
        styleMs: Math.round((after.RecalcStyleDuration - before.RecalcStyleDuration) * 1000),
        work,
      };
      results.push(result);
      console.log(JSON.stringify(result));
      if (style) await style.evaluate((element) => element.remove());
      if (variant === 'pause-initial-motion')
        await page.evaluate(() =>
          document
            .getAnimations()
            .filter((animation) => animation.effect?.getTiming().iterations === Infinity)
            .forEach((animation) => animation.play()),
        );
    }
    await page.close();
  }
} finally {
  await browser.close();
}
await writeFile(
  `.hallmark/scroll-${label}.json`,
  JSON.stringify(
    {
      base,
      methodology:
        'Warmed content; native CDP wheel gestures; rAF observation without JS-driven scrolling. Trace durations sum work across threads and are not wall time.',
      results,
    },
    null,
    2,
  ),
);
