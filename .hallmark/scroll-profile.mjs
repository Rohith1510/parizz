import { chromium } from '@playwright/test';
import fs from 'node:fs';
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const results = [];
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    await page.goto('http://localhost:3100/');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
    for (const scroll of [false, true]) {
      await page.evaluate(() => scrollTo(0, 0));
      const before = await metrics();
      const frames = await page.evaluate((scroll) => new Promise(resolve => {
        const gaps = []; let start; let last;
        const step = now => {
          if (!start) { start = now; last = now; }
          else { gaps.push(now - last); last = now; }
          const elapsed = now - start;
          if (scroll) {
            const p = Math.min(1, elapsed / 4000);
            const progress = p < .5 ? p * 2 : (1 - p) * 2;
            window.scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * progress, behavior: 'instant' });
          }
          if (elapsed < 4000) requestAnimationFrame(step);
          else { gaps.sort((a,b) => a-b); resolve({ count: gaps.length, p95ms: gaps[Math.floor(gaps.length * .95)], gapsOver33ms: gaps.filter(g => g > 33.5).length }); }
        };
        requestAnimationFrame(step);
      }), scroll);
      const after = await metrics();
      results.push({ width, phase: scroll ? 'scroll' : 'idle', ...frames, taskMs: Math.round((after.TaskDuration - before.TaskDuration) * 1000), scriptMs: Math.round((after.ScriptDuration - before.ScriptDuration) * 1000), styleMs: Math.round((after.RecalcStyleDuration - before.RecalcStyleDuration) * 1000) });
    }
    await page.close();
  }
  await browser.close();
  fs.writeFileSync('.hallmark/scroll-' + process.argv[2] + '.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results));
})().catch(e => { console.error(e.message); process.exit(1); });
