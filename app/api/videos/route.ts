import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { currentUser } from '@/lib/supabase/server';
import { adminClient } from '@/lib/supabase/admin';
import { sameOrigin, limit, readJson, apiError, AppError } from '@/lib/http';
import { MAX_VIDEO_BYTES, VIDEO_BUCKET, VIDEO_STAGING_BUCKET, videoPathPattern } from '@/lib/media';
import { prepareVideo, VideoProcessingError } from '@/lib/video-processing';

export const maxDuration = 180;
const input = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('prepare'),
    bytes: z.number().int().positive().max(MAX_VIDEO_BYTES),
    type: z
      .string()
      .max(128)
      .regex(/^(video\/[a-z0-9.+-]+|application\/octet-stream)$/i),
  }),
  z.object({ action: z.literal('complete'), path: z.string().regex(videoPathPattern) }),
]);

export async function POST(request: Request) {
  try {
    await sameOrigin();
    const user = await currentUser();
    if (!user) throw new AppError('Sign in to add a video.', 401);
    const db = adminClient();
    if (!db) throw new AppError('Video uploads are not configured yet.', 503);
    const parsed = input.safeParse(await readJson(request));
    if (!parsed.success) throw new AppError('Choose a video under 20 MB.');
    if (parsed.data.action === 'prepare') {
      await limit('video-upload:' + user.id, 6, 3600);
      const contentType =
        parsed.data.type.toLowerCase() === 'video/mp4' ? 'video/mp4' : 'application/octet-stream';
      const { data: bucket, error: bucketError } = await db.storage.getBucket(VIDEO_STAGING_BUCKET);
      if (
        bucketError ||
        !bucket ||
        (bucket.allowed_mime_types && !bucket.allowed_mime_types.includes(contentType))
      )
        throw new AppError(
          'This video format is waiting for an upload update. Please try again later.',
          503,
        );
      const path = user.id + '/' + randomUUID() + '.mp4';
      const { error: leaseError } = await db
        .from('photo_uploads')
        .insert({ path, user_id: user.id, bucket: VIDEO_STAGING_BUCKET });
      if (leaseError)
        throw new AppError(
          'Video uploads need the latest media migration. Please try again after setup.',
          503,
        );
      const { data, error } = await db.storage
        .from(VIDEO_STAGING_BUCKET)
        .createSignedUploadUrl(path, { upsert: false });
      if (error) throw new AppError('Could not prepare the video upload. Please retry.', 503);
      return Response.json({ path, signedUrl: data.signedUrl, contentType });
    }
    await limit('video-check:' + user.id, 18, 3600);
    const path = parsed.data.path;
    if (!path.startsWith(user.id + '/')) throw new AppError('Use your own video.', 403);
    const { data: lease } = await db
      .from('photo_uploads')
      .select('created_at,bucket')
      .eq('path', path)
      .eq('user_id', user.id)
      .maybeSingle();
    if (!lease || Date.parse(lease.created_at) < Date.now() - 3600000)
      throw new AppError('This video upload expired. Choose it again to retry.');
    if (lease.bucket === VIDEO_BUCKET) return Response.json({ path });
    if (lease.bucket !== VIDEO_STAGING_BUCKET) throw new AppError('Invalid video upload.');
    const { data: blob, error: downloadError } = await db.storage
      .from(VIDEO_STAGING_BUCKET)
      .download(path);
    if (downloadError || !blob)
      throw new AppError('Your video upload is incomplete. Choose it again to retry.');
    if (blob.size > MAX_VIDEO_BYTES) throw new AppError('Choose a video under 20 MB.');
    let video;
    try {
      video = await prepareVideo(new Uint8Array(await blob.arrayBuffer()), () =>
        limit('video-convert:' + user.id, 6, 3600),
      );
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (error instanceof VideoProcessingError) throw new AppError(error.message, error.status);
      throw new AppError(error instanceof Error ? error.message : 'This video could not be read.');
    }
    const { error: copyError } = await db.storage.from(VIDEO_BUCKET).upload(path, video.bytes, {
      contentType: 'video/mp4',
      cacheControl: '31536000',
      upsert: false,
    });
    if (copyError) {
      const { data: existing, error } = await db.storage
        .from(VIDEO_BUCKET)
        .list(user.id, { search: path.split('/')[1], limit: 2 });
      if (error || !existing?.some((object) => object.name === path.split('/')[1]))
        throw new AppError('Could not finish the video upload. Please retry.', 503);
    }
    const { data: promoted, error: promotionError } = await db
      .from('photo_uploads')
      .update({ bucket: VIDEO_BUCKET })
      .eq('path', path)
      .eq('user_id', user.id)
      .eq('bucket', VIDEO_STAGING_BUCKET)
      .select('path');
    if (promotionError || !promoted?.length)
      throw new AppError('Could not finish the video upload. Please retry.', 503);
    await db
      .from('photo_deletions')
      .upsert(
        { bucket: VIDEO_STAGING_BUCKET, path },
        { onConflict: 'bucket,path', ignoreDuplicates: true },
      );
    return Response.json({ path });
  } catch (error) {
    return apiError(error);
  }
}
