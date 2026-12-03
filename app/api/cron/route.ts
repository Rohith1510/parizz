import { timingSafeEqual } from 'node:crypto';
import { adminClient } from '@/lib/supabase/admin';
export async function POST(request: Request) {
  const expected = 'Bearer ' + process.env.CRON_SECRET;
  const actual = request.headers.get('authorization') || '';
  const expectedBytes = Buffer.from(expected),
    actualBytes = Buffer.from(actual);
  if (
    !process.env.CRON_SECRET ||
    expectedBytes.length !== actualBytes.length ||
    !timingSafeEqual(expectedBytes, actualBytes)
  )
    return new Response('Unauthorized', { status: 401 });
  const db = adminClient();
  if (!db) return new Response('Not configured', { status: 503 });
  const cutoff = new Date(Date.now() - 86400000).toISOString();
  const { error: queueError } = await db.rpc('queue_abandoned_photos', {});
  if (queueError) return new Response('Could not prepare cleanup', { status: 503 });
  const { data: queued, error: queuedError } = await db
    .from('photo_deletions')
    .select('path,bucket')
    .lte('not_before', new Date().toISOString())
    .order('created_at')
    .limit(50);
  if (queuedError) return new Response('Media cleanup needs the latest migration', { status: 503 });
  let removed = 0;
  for (const photo of queued || []) {
    const { data: lease, error: leaseError } = await db
      .from('photo_uploads')
      .select('path')
      .eq('path', photo.path)
      .eq('bucket', photo.bucket)
      .maybeSingle();
    if (leaseError || lease) continue;
    let query = db.from('gifts').select('id');
    query =
      photo.bucket === 'gift-photos'
        ? query.or(`photo_path.eq.${photo.path},additional_photo_paths.cs.{${photo.path}}`)
        : query.eq('video_path', photo.path);
    const { data: used, error: lookupError } =
      photo.bucket === 'gift-video-uploads'
        ? { data: null, error: null }
        : await query.limit(1).maybeSingle();
    if (lookupError || used) continue;
    const { error } = await db.storage.from(photo.bucket).remove([photo.path]);
    if (!error) {
      await db.from('photo_deletions').delete().eq('path', photo.path).eq('bucket', photo.bucket);
      await db.from('photo_uploads').delete().eq('path', photo.path).eq('bucket', photo.bucket);
      removed++;
    }
  }
  const { data: oldLimits } = await db
    .from('rate_limits')
    .select('key')
    .lt('expires_at', cutoff)
    .limit(500);
  if (oldLimits?.length)
    await db
      .from('rate_limits')
      .delete()
      .in(
        'key',
        oldLimits.map((r) => r.key),
      );
  return Response.json({ photosRemoved: removed });
}
