// Isolated UI check: every mutation is mocked; no Supabase posts are deleted.
import { build } from 'esbuild';
import { chromium, expect } from '@playwright/test';

const bundle = await build({
  stdin: {
    contents: `import React from 'react';
      import {createRoot} from 'react-dom/client';
      import {GiftForm} from './components/gift-form';
      import {previewGifts} from './lib/gifts/preview';
      window.deleteCalls=0; window.submitCalls=0;
      window.deleteBehavior=()=>new Promise(resolve=>window.finishDelete=resolve);
      document.addEventListener('submit',()=>window.submitCalls++,true);
      createRoot(document.getElementById('root')).render(<div className="container page form-page"><GiftForm gift={previewGifts[0]} preview /></div>);`,
    resolveDir: process.cwd(),
    loader: 'tsx',
  },
  bundle: true,
  write: false,
  format: 'iife',
  platform: 'browser',
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.css': 'empty' },
  logLevel: 'silent',
  plugins: [
    {
      name: 'isolated-client-dependencies',
      setup(builder) {
        builder.onResolve({ filter: /^next\/(image|link|navigation)$/ }, (args) => ({
          path: args.path,
          namespace: 'check',
        }));
        builder.onResolve({ filter: /lib\/gifts\/actions$/ }, () => ({
          path: 'mutations',
          namespace: 'check',
        }));
        builder.onLoad({ filter: /.*/, namespace: 'check' }, (args) => ({
          loader: 'tsx',
          resolveDir: process.cwd(),
          contents:
            args.path === 'next/navigation'
              ? `export function useRouter(){return {push:(url)=>window.destination=url,refresh:()=>{}}}`
              : args.path === 'next/link'
                ? `import React from 'react';export default function Link(props){return <a {...props}/>} `
                : args.path === 'next/image'
                  ? `import React from 'react';export default function Image({fill,priority,fetchPriority,sizes,...props}){return <img {...props} style={fill?{position:'absolute',inset:0,width:'100%',height:'100%'}:undefined}/>} `
                  : `export async function publishGift(){throw new Error('Unexpected publish')};export async function deleteGift(id){window.deleteCalls++;return window.deleteBehavior(id)}`,
        }));
      },
    },
  ],
});

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
});
try {
  const page = await browser.newPage();
  await page.goto('http://localhost:3000/preview/share');
  await expect(page.getByRole('button', { name: 'Delete find', exact: true })).toHaveCount(0);
  const styles = await page
    .locator('head link[rel=stylesheet],head style')
    .evaluateAll((nodes) => nodes.map((node) => node.outerHTML).join(''));
  await page.route('**/__delete_controls_check', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html><head>${styles}</head><body><main id="root"></main></body></html>`,
    }),
  );
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('http://localhost:3000/__delete_controls_check');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() => document.fonts.ready);
    const remove = page.getByRole('button', { name: 'Delete find', exact: true });
    const save = page.getByRole('button', { name: 'Save changes', exact: true });
    await expect(remove).toBeVisible();
    expect(
      await remove.evaluate((el) =>
        Boolean(el.closest('form') && el.closest('.publish-row.edit-actions')),
      ),
    ).toBe(true);
    const saveBounds = await save.boundingBox(),
      deleteBounds = await remove.boundingBox();
    if (width <= 600) {
      expect(deleteBounds.y).toBeGreaterThan(saveBounds.y + saveBounds.height);
      expect(deleteBounds.width).toBeCloseTo(saveBounds.width, 0);
    } else expect(Math.abs(deleteBounds.y - saveBounds.y)).toBeLessThanOrEqual(1);
    await page.getByLabel('What did you find?').fill('An edit worth keeping');
    const actions = page.locator('.publish-row.edit-actions');
    await actions.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await actions.screenshot({ path: `.hallmark/screens/edit-actions-${width}.png` });
    await remove.click();
    const confirmation = page.getByRole('group', { name: 'Delete find confirmation', exact: true });
    await expect(confirmation).toBeVisible();
    expect(await page.evaluate(() => window.deleteCalls)).toBe(0);
    await page.getByRole('button', { name: 'Keep find', exact: true }).click();
    await expect(confirmation).toHaveCount(0);
    await expect(page.getByLabel('What did you find?')).toHaveValue('An edit worth keeping');
    expect(await page.evaluate(() => window.submitCalls)).toBe(0);
    await remove.click();
    await actions.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await actions.screenshot({ path: `.hallmark/screens/edit-delete-confirm-${width}.png` });
    await page.evaluate(() => {
      const button = document.querySelector('.gift-delete-actions .danger');
      button.click();
      button.click();
    });
    await expect(page.getByRole('button', { name: 'Deleting…', exact: true })).toBeDisabled();
    await expect(save).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Keep find', exact: true })).toBeDisabled();
    expect(await page.evaluate(() => window.deleteCalls)).toBe(1);
    await page.evaluate(() => window.finishDelete({ error: 'Could not delete now. Retry.' }));
    await expect(confirmation.getByRole('alert')).toContainText('Could not delete now. Retry.');
    await expect(save).toBeEnabled();
    await expect(page.getByLabel('What did you find?')).toHaveValue('An edit worth keeping');
    await page.evaluate(() => {
      window.deleteBehavior = async () => {
        throw new Error('Mock connection failure');
      };
    });
    await remove.click();
    await expect(confirmation.getByRole('alert')).toContainText('Please retry.');
    await expect(save).toBeEnabled();
    await page.evaluate(() => {
      window.deleteBehavior = async () => ({ success: true });
    });
    await remove.click();
    await expect.poll(() => page.evaluate(() => window.destination)).toBe('/account');
    expect(await page.evaluate(() => window.deleteCalls)).toBe(3);
    expect(await page.evaluate(() => window.submitCalls)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    console.log({
      width,
      layout: 'inside form',
      cancel: 'preserves input',
      confirmation: 'required',
      duplicate: 'blocked',
      failure: 'retryable',
      mutations: 'mocked',
    });
  }
} finally {
  await browser.close();
}
