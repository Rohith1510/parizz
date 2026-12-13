import 'server-only';
import { serverClient, currentUser } from '@/lib/supabase/server';
import type { GiftWithAuthor } from '@/lib/database.types';
import { decodeCursor, type Filters } from '@/lib/domain';
import { tagsForCategory } from '@/lib/gift-categories';
export const PAGE_SIZE = 12;
const selection = '*, profiles(display_name)';
export async function discover(filters: Filters) {
  const db = await serverClient();
  if (!db)
    return {
      gifts: [] as GiftWithAuthor[],
      count: 0,
      unconfigured: true,
      error: false,
      hasNext: false,
      hasPrevious: false,
    };
  const client = db;
  function matching(countOnly = false) {
    let query = client
      .from('gifts')
      .select(countOnly ? 'id' : selection, { count: 'exact', head: countOnly })
      .eq('moderation_status', 'published');
    if (filters.q)
      query = query.textSearch('search_document', filters.q, {
        type: 'websearch',
        config: 'simple',
      });
    if (filters.budget) query = query.lte('price_paise', Number(filters.budget) * 100);
    if (filters.interest) query = query.overlaps('interests', tagsForCategory(filters.interest));
    if (filters.recipient) query = query.eq('recipient', filters.recipient);
    if (filters.occasion) query = query.eq('occasion', filters.occasion);
    return query;
  }
  const cursor = decodeCursor(filters.cursor),
    backward = Boolean(cursor && filters.direction === 'previous');
  let query = matching();
  if (cursor) {
    const rank = backward ? 'lt' : 'gt',
      time = backward ? 'gt' : 'lt',
      id = backward ? 'lt' : 'gt';
    query = query.or(
      `curated_rank.${rank}.${cursor.r},and(curated_rank.eq.${cursor.r},created_at.${time}.${cursor.t}),and(curated_rank.eq.${cursor.r},created_at.eq.${cursor.t},id.${id}.${cursor.i})`,
    );
  }
  const [rows, total] = await Promise.all([
    query
      .order('curated_rank', { ascending: !backward })
      .order('created_at', { ascending: backward })
      .order('id', { ascending: !backward })
      .limit(PAGE_SIZE + 1),
    matching(true),
  ]);
  const { data, error } = rows;
  const extra = (data?.length || 0) > PAGE_SIZE;
  const gifts = (data || []).slice(0, PAGE_SIZE) as unknown as GiftWithAuthor[];
  if (backward) gifts.reverse();
  const user = await currentUser();
  if (user && gifts.length) {
    const { data: saves } = await db
      .from('saved_gifts')
      .select('gift_id')
      .eq('user_id', user.id)
      .in(
        'gift_id',
        gifts.map((g) => g.id),
      );
    const saved = new Set(saves?.map((s) => s.gift_id));
    gifts.forEach((g) => (g.saved = saved.has(g.id)));
  }
  return {
    gifts,
    count: total.count || 0,
    unconfigured: false,
    error: Boolean(error || total.error),
    hasNext: backward ? Boolean(cursor) : extra,
    hasPrevious: backward ? extra : Boolean(cursor),
  };
}
export async function getGift(id: string) {
  const db = await serverClient();
  if (!db) return null;
  const { data } = await db.from('gifts').select(selection).eq('id', id).maybeSingle();
  if (!data) return null;
  const gift = data as unknown as GiftWithAuthor;
  const user = await currentUser();
  if (user) {
    const { data: save } = await db
      .from('saved_gifts')
      .select('gift_id')
      .eq('user_id', user.id)
      .eq('gift_id', id)
      .maybeSingle();
    gift.saved = Boolean(save);
  }
  return gift;
}
export async function savedGifts(page = 1) {
  const db = await serverClient();
  const user = await currentUser();
  if (!db || !user) return { gifts: [] as GiftWithAuthor[], count: 0, error: false };
  const { data, count, error } = await db
    .from('saved_gifts')
    .select('gift_id, gifts!inner(*, profiles(display_name))', { count: 'exact' })
    .eq('user_id', user.id)
    .eq('gifts.moderation_status', 'published')
    .order('created_at', { ascending: false })
    .order('gift_id')
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  return {
    gifts: (data || []).map((row) => ({
      ...(row as unknown as { gifts: GiftWithAuthor }).gifts,
      saved: true,
    })),
    count: count || 0,
    error: Boolean(error),
  };
}
