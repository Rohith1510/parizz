export const MAX_PHOTOS = 5;
export const MAX_VIDEO_BYTES = 20 * 1024 * 1024;
export const MAX_VIDEO_SECONDS = 30;
export const VIDEO_STAGING_BUCKET = 'gift-video-uploads';
export const VIDEO_BUCKET = 'gift-videos';
export const videoPathPattern = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.mp4$/;
export const MEDIA_ACCEPT =
  'image/jpeg,image/png,image/webp,video/*,.mov,.mkv,.avi,.m4v,.3gp,.3g2,.mpg,.mpeg,.ts,.mts,.m2ts,.wmv,.flv,.ogv';

export function isVideoFile(file: { type: string; name: string }) {
  return (
    file.type.toLowerCase().startsWith('video/') ||
    /\.(mp4|mov|webm|mkv|avi|m4v|3gp|3g2|mpg|mpeg|ts|mts|m2ts|wmv|flv|ogv)$/i.test(file.name)
  );
}
