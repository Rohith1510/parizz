import { z } from 'zod';
import { getGift } from '@/lib/gifts/queries';
import { sellerUrl } from '@/lib/domain';
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response('Gift not found', { status: 404 });
  const gift = await getGift(id);
  if (!gift || !sellerUrl.safeParse(gift.source_url).success)
    return new Response('This seller link is unavailable.', { status: 404 });
  return new Response(null, {
    status: 302,
    headers: {
      Location: gift.source_url,
      'Cache-Control': 'private, no-store',
      'Referrer-Policy': 'no-referrer',
    },
  });
}
