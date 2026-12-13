import 'server-only';
import { createFile, type MP4BoxBuffer } from 'mp4box';
import { MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS } from './media';

export class VideoDurationError extends Error {
  constructor() {
    super('Keep the video to 30 seconds or less.');
  }
}

export function validateVideo(bytes: Uint8Array) {
  if (!bytes.byteLength || bytes.byteLength > MAX_VIDEO_BYTES)
    throw new Error('Choose a video under 20 MB.');
  if (bytes.length < 16 || new TextDecoder().decode(bytes.subarray(4, 8)) !== 'ftyp')
    throw new Error('Choose an MP4 video exported with H.264 encoding.');
  const brand = new TextDecoder().decode(bytes.subarray(8, 12));
  if (
    !['isom', 'iso2', 'iso4', 'iso5', 'iso6', 'mp41', 'mp42', 'avc1', 'M4V ', 'MSNV'].includes(
      brand,
    )
  )
    throw new Error('This container needs conversion to MP4.');
  try {
    const file = createFile(false);
    let invalid = false;
    file.onError = () => {
      invalid = true;
    };
    const buffer = bytes.slice().buffer as MP4BoxBuffer;
    buffer.fileStart = 0;
    file.appendBuffer(buffer);
    file.flush();
    const info = file.getInfo();
    if (
      invalid ||
      !info ||
      !info.hasMoov ||
      info.isFragmented ||
      info.videoTracks.length !== 1 ||
      info.audioTracks.length > 1 ||
      info.tracks.length > 2
    )
      throw new Error('format');
    const seconds = info.duration / info.timescale;
    if (
      !Number.isFinite(seconds) ||
      seconds <= 0 ||
      seconds > MAX_VIDEO_SECONDS + 0.05 ||
      info.tracks.some(
        (t) =>
          !Number.isFinite(t.duration / t.timescale) ||
          Math.max(t.duration, t.samples_duration || 0) / t.timescale > MAX_VIDEO_SECONDS + 0.05,
      )
    )
      throw new Error('duration');
    const video = info.videoTracks[0];
    if (
      !/^avc[13]\./.test(video.codec) ||
      !video.nb_samples ||
      !video.size ||
      video.video!.width > 4096 ||
      video.video!.height > 4096 ||
      info.audioTracks.some((track) => !/^mp4a\.40\./.test(track.codec))
    )
      throw new Error('codec');
    return { seconds, width: video.video!.width, height: video.video!.height };
  } catch (error) {
    if (error instanceof Error && error.message === 'duration') throw new VideoDurationError();
    throw new Error('Use a standard H.264 MP4 with optional AAC audio, up to 30 seconds.');
  }
}
