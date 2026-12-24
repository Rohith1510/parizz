import { parseFilters } from '@/lib/domain';
import { discover, PAGE_SIZE, savedGifts } from '@/lib/gifts/queries';
import { currentUser } from '@/lib/supabase/server';

const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' };

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const filters = parseFilters(Object.fromEntries(params));
  if (!filters.cursor || filters.direction !== 'next')
    return new Response(null, { status: 400, headers });

  const saved = params.get('saved') === '1';
  if (saved && !(await currentUser())) return new Response(null, { status: 401, headers });

  const result = saved
    ? await savedGifts(1, filters.cursor)
    : await discover(filters, PAGE_SIZE, { withTotal: false });
  if (result.error) return new Response(null, { status: 503, headers });
  return Response.json({ gifts: result.gifts, next: result.next }, { headers });
}
