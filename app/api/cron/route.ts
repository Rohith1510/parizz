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
  const { data: queued } = await db
    .from('photo_deletions')
    .select('path')
    .order('created_at')
    .limit(50);
  let removed = 0;
  for (const photo of queued || []) {
    const { data: used, error: lookupError } = await db
      .from('gifts')
      .select('id')
      .eq('photo_path', photo.path)
      .maybeSingle();
    if (lookupError || used) continue;
    const { error } = await db.storage.from('gift-photos').remove([photo.path]);
    if (!error) {
      await db.from('photo_deletions').delete().eq('path', photo.path);
      await db.from('photo_uploads').delete().eq('path', photo.path);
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
