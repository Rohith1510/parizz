import { z } from 'zod';
import { serverClient } from '@/lib/supabase/server';
import { sellerUrl } from '@/lib/domain';
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response('Gift not found', { status: 404 });
  const db = await serverClient();
  const gift =
    db &&
    (
      await db
        .from('gifts')
        .select('source_url')
        .eq('id', id)
        .eq('moderation_status', 'published')
        .maybeSingle()
    ).data;
  const url = sellerUrl.safeParse(gift?.source_url);
  if (!url.success) return new Response('This source link is unavailable.', { status: 404 });
  return new Response(null, {
    status: 302,
    headers: {
      Location: url.data,
      'Cache-Control': 'private, no-store',
      'Referrer-Policy': 'no-referrer',
    },
  });
}
