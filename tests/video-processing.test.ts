import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { path as binary } from '@seankit/ffmpeg';
import { createFile, type MP4BoxBuffer } from 'mp4box';
import { prepareVideo, VideoProcessingError } from '../lib/video-processing';
import { validateVideo } from '../lib/video-validation';
import { isVideoFile, MAX_VIDEO_BYTES } from '../lib/media';

const execute = promisify(execFile);
test('video inputs are converted to bounded browser-compatible MP4', async (t) => {
  const ffmpeg = binary;
  assert.ok(ffmpeg, 'The bundled converter must be installed.');
  const root = await mkdtemp(join(tmpdir(), 'parizz-video-tests-'));
  const sample = join(root, 'sample.mp4');
  await writeFile(sample, await readFile(new URL('./fixtures/flower.mp4', import.meta.url)));
  try {
    await t.test('compatible MP4 avoids conversion and its quota hook', async () => {
      const original = await readFile(sample);
      const result = await prepareVideo(original, async () => {
        assert.fail('Unnecessary conversion');
      });
      assert.equal(result.converted, false);
      assert.equal(result.bytes, original);
    });
    for (const [extension, codec, codecArgs] of [
      ['mov', 'mpeg4', []],
      ['mov', 'libx264', []],
      ['webm', 'libvpx-vp9', ['-deadline', 'realtime', '-cpu-used', '8']],
      ['avi', 'mpeg4', []],
      ['mkv', 'ffv1', []],
      [
        'mp4',
        'libx265',
        ['-preset', 'ultrafast', '-x265-params', 'pools=1:frame-threads=1:log-level=error'],
      ],
    ] as const) {
      await t.test(`${extension}/${codec} converts to H.264 MP4`, async () => {
        const input = join(root, `${codec}.${extension}`);
        await execute(
          ffmpeg,
          [
            '-hide_banner',
            '-loglevel',
            'error',
            '-nostdin',
            '-y',
            '-threads',
            '2',
            '-i',
            sample,
            '-t',
            '1',
            '-an',
            '-vf',
            'scale=160:90',
            '-c:v',
            codec,
            '-threads',
            '2',
            ...codecArgs,
            input,
          ],
          { timeout: 30000, windowsHide: true },
        );
        let conversions = 0;
        const result = await prepareVideo(await readFile(input), async () => {
          conversions++;
        });
        assert.equal(result.converted, true);
        assert.equal(conversions, 1);
        const info = validateVideo(result.bytes);
        assert.ok(info.seconds > 0 && info.seconds <= 30);
        assert.ok(info.width <= 1280 && info.height <= 1280);
      });
    }
    await t.test('WebM Opus audio survives conversion as AAC', async () => {
      const input = join(root, 'with-audio.webm');
      await execute(
        ffmpeg,
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-nostdin',
          '-y',
          '-i',
          sample,
          '-f',
          'lavfi',
          '-i',
          'sine=frequency=440:duration=1',
          '-map',
          '0:v:0',
          '-map',
          '1:a:0',
          '-t',
          '1',
          '-vf',
          'scale=160:90',
          '-c:v',
          'libvpx-vp9',
          '-deadline',
          'realtime',
          '-cpu-used',
          '8',
          '-threads',
          '2',
          '-c:a',
          'libopus',
          input,
        ],
        { timeout: 30000, windowsHide: true },
      );
      const result = await prepareVideo(await readFile(input));
      validateVideo(result.bytes);
      const file = createFile(false);
      const buffer = Uint8Array.from(result.bytes).buffer as MP4BoxBuffer;
      buffer.fileStart = 0;
      file.appendBuffer(buffer);
      file.flush();
      assert.equal(file.getInfo().audioTracks.length, 1);
      assert.match(file.getInfo().audioTracks[0].codec, /^mp4a\.40\./);
    });
    await t.test('conversion quota denial stops before invoking the converter', async () => {
      const denied = new Error('Quota reached');
      await assert.rejects(
        prepareVideo(Buffer.from('needs conversion'), async () => {
          throw denied;
        }),
        (error) => error === denied,
      );
    });
    await t.test('overlong non-MP4 is rejected rather than silently clipped', async () => {
      const input = join(root, 'long.mkv');
      await execute(
        ffmpeg,
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-nostdin',
          '-y',
          '-f',
          'lavfi',
          '-i',
          'color=c=black:s=64x64:r=2:d=31',
          '-c:v',
          'ffv1',
          input,
        ],
        { timeout: 30000, windowsHide: true },
      );
      await assert.rejects(prepareVideo(await readFile(input)), /30 seconds/);
    });
    await t.test('invalid media, playlists and oversize uploads cannot be published', async () => {
      await assert.rejects(prepareVideo(Buffer.from('not a video')), /could not be read/);
      await assert.rejects(
        prepareVideo(Buffer.from('#EXTM3U\nhttps://example.com/video.ts\n')),
        /could not be read/,
      );
      await assert.rejects(prepareVideo(new Uint8Array(MAX_VIDEO_BYTES + 1)), /20 MB/);
    });
    await t.test('missing converter returns an honest configuration error', async () => {
      const previous = process.env.FFMPEG_PATH;
      process.env.FFMPEG_PATH = join(root, 'does-not-exist');
      try {
        await assert.rejects(
          prepareVideo(Buffer.from('not mp4')),
          (error: unknown) => error instanceof VideoProcessingError && error.status === 503,
        );
      } finally {
        if (previous === undefined) delete process.env.FFMPEG_PATH;
        else process.env.FFMPEG_PATH = previous;
      }
    });
    await t.test('file picker recognizes phone formats and missing MIME types', () => {
      assert.equal(isVideoFile({ name: 'iphone.MOV', type: 'video/quicktime' }), true);
      assert.equal(isVideoFile({ name: 'clip.mkv', type: '' }), true);
      assert.equal(isVideoFile({ name: 'clip', type: 'video/webm' }), true);
      assert.equal(isVideoFile({ name: 'note.txt', type: 'text/plain' }), false);
    });
  } finally {
    assert.equal(dirname(resolve(root)), resolve(tmpdir()));
    assert.ok(basename(root).startsWith('parizz-video-tests-'));
    await rm(root, { recursive: true, force: true });
  }
});
