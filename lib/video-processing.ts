import 'server-only';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { path as bundledFFmpeg } from '@seankit/ffmpeg';
import { MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS } from './media';
import { validateVideo, VideoDurationError } from './video-validation';

const execute = promisify(execFile);

export class VideoProcessingError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export async function prepareVideo(
  bytes: Uint8Array,
  beforeConversion: () => Promise<void> = async () => {},
) {
  if (!bytes.length || bytes.length > MAX_VIDEO_BYTES)
    throw new VideoProcessingError('Choose a video under 20 MB.');
  try {
    validateVideo(bytes);
    return { bytes, converted: false };
  } catch (error) {
    if (error instanceof VideoDurationError) throw error;
  }
  const binary = process.env.FFMPEG_PATH || bundledFFmpeg;
  if (!binary)
    throw new VideoProcessingError(
      'Video conversion is not available yet. Please try again later.',
      503,
    );
  await beforeConversion();
  const directory = await mkdtemp(join(tmpdir(), 'parizz-video-'));
  try {
    const input = join(directory, 'source');
    const output = join(directory, 'ready.mp4');
    await writeFile(input, bytes);
    try {
      await execute(
        binary,
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-nostdin',
          '-y',
          '-max_alloc',
          '67108864',
          '-threads',
          '2',
          '-filter_threads',
          '1',
          // Reject playlists, remote references, devices and image sequences.
          '-protocol_whitelist',
          'file,pipe',
          '-format_whitelist',
          'mov,matroska,webm,avi,mpeg,mpegts,ogg,asf,flv',
          '-i',
          input,
          '-map',
          '0:V:0',
          '-map',
          '0:a:0?',
          '-map_metadata',
          '-1',
          '-map_chapters',
          '-1',
          // Decode slightly beyond the limit so overlong input is rejected, not silently trimmed.
          '-t',
          String(MAX_VIDEO_SECONDS + 0.2),
          '-vf',
          'scale=w=min(1280\\,iw):h=min(1280\\,ih):force_original_aspect_ratio=decrease:force_divisible_by=2',
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          '24',
          '-threads',
          '2',
          '-maxrate',
          '2500k',
          '-bufsize',
          '5000k',
          '-pix_fmt',
          'yuv420p',
          '-r',
          '30',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          '-ac',
          '2',
          '-fs',
          String(MAX_VIDEO_BYTES),
          '-movflags',
          '+faststart',
          '-f',
          'mp4',
          output,
        ],
        { timeout: 90000, killSignal: 'SIGKILL', maxBuffer: 64 * 1024, windowsHide: true },
      );
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT' || code === 'EACCES')
        throw new VideoProcessingError(
          'Video conversion is not available yet. Please try again later.',
          503,
        );
      if ((error as { killed?: boolean }).killed)
        throw new VideoProcessingError(
          'This video took too long to process. Try a shorter or smaller clip.',
        );
      throw new VideoProcessingError(
        'This video could not be read. Choose another clip or export it again.',
      );
    }
    const info = await stat(output);
    if (!info.size || info.size > MAX_VIDEO_BYTES)
      throw new VideoProcessingError('Choose a smaller video under 20 MB.');
    const ready = await readFile(output);
    try {
      validateVideo(ready);
    } catch (error) {
      if (error instanceof VideoDurationError) throw error;
      throw new VideoProcessingError(
        'This video could not be prepared. Choose another clip or export it again.',
      );
    }
    return { bytes: ready, converted: true };
  } finally {
    // Only this server-created temporary directory is removed.
    if (
      dirname(resolve(directory)) !== resolve(tmpdir()) ||
      !basename(directory).startsWith('parizz-video-')
    )
      throw new Error('Unexpected video workspace path.');
    await rm(directory, { recursive: true, force: true });
  }
}
