// Local component acceptance check. Transfers are mocked; no account or storage writes.
import { build } from 'esbuild';
import { chromium, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const baseURL = process.env.PARIZZ_TEST_URL || 'http://localhost:3000';

async function main() {
  const output = await build({
    stdin: {
      contents: `import React, {useState} from 'react';
        import {createRoot} from 'react-dom/client';
        import {GiftMediaEditor} from './components/gift-media-editor';
        function Harness(){const [photos,setPhotos]=useState([]),[video,setVideo]=useState('');
          return <div className="container page"><div style={{maxWidth:400}}>
            <input aria-label="Story to retain" defaultValue="A story worth keeping" />
            <GiftMediaEditor photos={photos} video={video} preview={false} disabled={false}
              onPhotos={setPhotos} onVideo={setVideo} onUploading={()=>{}} />
          </div></div>}
        createRoot(document.getElementById('root')).render(<Harness/>);`,
      resolveDir: process.cwd(),
      loader: 'tsx',
    },
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    outfile: 'check.js',
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.NEXT_PUBLIC_SUPABASE_URL': JSON.stringify(baseURL),
    },
    loader: { '.css': 'empty' },
    logLevel: 'silent',
    plugins: [
      {
        name: 'image-test-double',
        setup(builder) {
          builder.onResolve({ filter: /^next\/image$/ }, () => ({
            path: 'image',
            namespace: 'test',
          }));
          builder.onLoad({ filter: /.*/, namespace: 'test' }, () => ({
            loader: 'tsx',
            contents: `import React from 'react';
        export default function Image({fill,priority,fetchPriority,sizes,...props}){
          return <img {...props} style={fill?{position:'absolute',inset:0,width:'100%',height:'100%'}:undefined}/>}`,
            resolveDir: process.cwd(),
          }));
        },
      },
    ],
  });
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
    await page.goto(baseURL + '/preview/share');
    const head = await page.locator('head').innerHTML();
    await page.route('**/__media_component_check', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html><head>${head}</head><body><main id="root"></main></body></html>`,
      }),
    );
    let releasePhoto, releaseVideo, releaseCheck;
    const photoGate = new Promise((resolve) => (releasePhoto = resolve));
    const videoGate = new Promise((resolve) => (releaseVideo = resolve));
    const checkGate = new Promise((resolve) => (releaseCheck = resolve));
    let succeed = false;
    const preparedTypes = [],
      transferredTypes = [];
    await page.route('**/api/photos', async (route) => {
      await photoGate;
      await route.fulfill({ json: { path: '/photos/cup.webp' } });
    });
    await page.route('**/api/videos', async (route) => {
      const payload = route.request().postDataJSON();
      if (payload.action === 'prepare') {
        preparedTypes.push(payload.type);
        return route.fulfill({
          json: {
            path: 'harness.mp4',
            signedUrl: baseURL + '/__signed_upload',
            contentType: payload.type === 'video/mp4' ? 'video/mp4' : 'application/octet-stream',
          },
        });
      }
      await checkGate;
      return route.fulfill(
        succeed
          ? { json: { path: 'harness.mp4' } }
          : { status: 503, json: { error: 'Video check unavailable. Please retry.' } },
      );
    });
    await page.route('**/__signed_upload', async (route) => {
      transferredTypes.push(route.request().headers()['content-type']);
      await videoGate;
      await route.fulfill({ status: 200, body: '' });
    });
    await page.route('**/storage/v1/object/public/gift-videos/**', async (route) =>
      route.fulfill({
        contentType: 'video/mp4',
        body: await readFile('tests/fixtures/flower.mp4'),
      }),
    );
    await page.goto(baseURL + '/__media_component_check');
    await page.addScriptTag({ content: output.outputFiles[0].text });
    await page.addStyleTag({ content: await readFile('components/gift-media.css', 'utf8') });
    const media = page.getByLabel('Photos and video', { exact: true });
    await media.setInputFiles(['public/photos/cup.webp', 'tests/fixtures/flower.mp4']);
    const status = page.getByRole('status');
    await expect(status).toContainText('Uploading photo 1 of 1');
    await expect(page.locator('.media-upload-overlay')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Add photos or video', exact: true }),
    ).toBeDisabled();
    expect(
      await page
        .locator('.media-spinner')
        .first()
        .evaluate((el) => getComputedStyle(el).animationName),
    ).toContain('ClipLoader');
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.screenshot({ path: '.hallmark/screens/upload-spinner-' + width + '.png' });
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('.media-spinner').first()).toHaveCSS('animation-name', 'none');
    releasePhoto();
    await expect(status).toContainText('Uploading video');
    releaseVideo();
    await expect(status).toContainText('Checking and preparing video');
    releaseCheck();
    await expect(page.getByRole('alert')).toContainText('Video check unavailable');
    await expect(page.locator('.media-upload-overlay')).toHaveCount(0);
    await expect(page.getByText('1 of 5 photos · 0 of 1 video', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Story to retain')).toHaveValue('A story worth keeping');
    succeed = true;
    // Classification/request contract only; genuine MOV conversion is tested in video-processing.test.ts.
    await media.setInputFiles({
      name: 'phone.MOV',
      mimeType: 'video/quicktime',
      buffer: await readFile('tests/fixtures/flower.mp4'),
    });
    await expect(page.getByRole('button', { name: 'Remove video', exact: true })).toBeVisible();
    await expect(page.locator('.media-upload-overlay')).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Add photos or video', exact: true }),
    ).toBeEnabled();
    expect(preparedTypes).toEqual(['video/mp4', 'video/quicktime']);
    expect(transferredTypes).toEqual(['video/mp4', 'application/octet-stream']);
    console.log(
      'Upload component: photo/video/checking spinner, reduced motion, failure retention and retry passed (mocked transfers).',
    );
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
