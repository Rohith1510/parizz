import 'server-only';
import { serverClient, currentUser } from '@/lib/supabase/server';
import { cache } from 'react';
import { cacheLife, cacheTag } from 'next/cache';
import { publicCatalogClient } from '@/lib/supabase/public';
import type { GiftCardData, GiftWithAuthor } from '@/lib/database.types';
import { decodeCursor, type Filters } from '@/lib/domain';
import { tagsForCategory } from '@/lib/gift-categories';
export const PAGE_SIZE = 12;
const selection = '*, profiles(display_name)';
const cardColumns =
  'id,title,source_name,source_url,photo_path,additional_photo_paths,video_path,price_paise,price_context,contribution_type,commercial_disclosure,interests,recipient,created_at,curated_rank,profiles(display_name)';
const legacyCardColumns = cardColumns.replace('additional_photo_paths,video_path,', '');
async function readCatalog(filters: Filters, size: number) {
  const db = publicCatalogClient();
  if (!db)
    return {
      gifts: [] as GiftCardData[],
      count: 0,
      unconfigured: true,
      error: false,
      hasNext: false,
      hasPrevious: false,
    };
  const client = db;
  function matching(countOnly = false, columns = cardColumns) {
    let query = client
      .from('gifts')
      .select(countOnly ? 'id' : columns, {
        count: countOnly || !filters.cursor ? 'exact' : undefined,
        head: countOnly,
      })
      .eq('moderation_status', 'published');
    if (filters.q)
      query = query.textSearch('search_document', filters.q, {
        type: 'websearch',
        config: 'simple',
      });
    if (filters.minPrice) query = query.gte('price_paise', Number(filters.minPrice) * 100);
    if (filters.budget) query = query.lte('price_paise', Number(filters.budget) * 100);
    if (filters.interest) query = query.overlaps('interests', tagsForCategory(filters.interest));
    if (filters.recipient) query = query.eq('recipient', filters.recipient);
    if (filters.occasion) query = query.eq('occasion', filters.occasion);
    return query;
  }
  const cursor = decodeCursor(filters.cursor),
    backward = Boolean(cursor && filters.direction === 'previous');
  function page(columns: string) {
    let query = matching(false, columns);
    if (cursor) {
      const rank = backward ? 'lt' : 'gt',
        time = backward ? 'gt' : 'lt',
        id = backward ? 'lt' : 'gt';
      query = query.or(
        `curated_rank.${rank}.${cursor.r},and(curated_rank.eq.${cursor.r},created_at.${time}.${cursor.t}),and(curated_rank.eq.${cursor.r},created_at.eq.${cursor.t},id.${id}.${cursor.i})`,
      );
    }
    return query
      .order('curated_rank', { ascending: !backward })
      .order('created_at', { ascending: backward })
      .order('id', { ascending: !backward })
      .limit(size + 1);
  }
  const [first, total] = await Promise.all([page(cardColumns), cursor ? matching(true) : null]);
  const rows = first.error?.code === '42703' ? await page(legacyCardColumns) : first;
  const { data, error } = rows;
  const extra = (data?.length || 0) > size;
  const gifts = (data || []).slice(0, size) as unknown as GiftCardData[];
  if (backward) gifts.reverse();
  if (error || total?.error) throw new Error('Public catalog unavailable');
  return {
    gifts,
    count: (total ?? rows).count ?? 0,
    unconfigured: false,
    error: false,
    hasNext: backward ? Boolean(cursor) : extra,
    hasPrevious: backward ? extra : Boolean(cursor),
  };
}
async function cachedCatalog(filters: Filters, size: number) {
  'use cache';
  cacheLife({ stale: 0, revalidate: 120, expire: 300 });
  cacheTag('public-catalog');
  return readCatalog(filters, size);
}

export async function discover(filters: Filters, size = PAGE_SIZE) {
  const [result, user] = await Promise.all([readPublicGifts(filters, size), currentUser()]);
  if (!user || !result.gifts.length) return result;
  const db = await serverClient();
  const { data } = await db!
    .from('saved_gifts')
    .select('gift_id')
    .eq('user_id', user.id)
    .in(
      'gift_id',
      result.gifts.map((gift) => gift.id),
    );
  const saved = new Set(data?.map((row) => row.gift_id));
  return { ...result, gifts: result.gifts.map((gift) => ({ ...gift, saved: saved.has(gift.id) })) };
}

export async function readPublicGifts(filters: Filters, size = PAGE_SIZE) {
  const bounded =
    !filters.q &&
    !filters.minPrice &&
    ['', '500', '1000', '2000'].includes(filters.budget) &&
    !filters.cursor &&
    filters.page === 1 &&
    [filters.occasion, filters.recipient, filters.interest].filter(Boolean).length <= 1;
  try {
    return await (bounded ? cachedCatalog : readCatalog)(
      { ...filters, direction: filters.cursor ? filters.direction : 'next' },
      size,
    );
  } catch {
    return {
      gifts: [] as GiftCardData[],
      count: 0,
      error: true,
      unconfigured: false,
      hasNext: false,
      hasPrevious: false,
    };
  }
}

type PublicGift = Omit<GiftWithAuthor, 'submission_key' | 'content_version'>;

async function publishedDetail(id: string) {
  'use cache';
  cacheLife({ stale: 0, revalidate: 120, expire: 300 });
  cacheTag('public-catalog');
  const db = publicCatalogClient();
  if (!db) return null;
  const lookup = (columns: string) =>
    db
      .from('gifts')
      .select(
        columns +
          ',author_id,description,original_language,price_recorded_at,occasion,reaction,moderation_status,updated_at',
      )
      .eq('id', id)
      .eq('moderation_status', 'published')
      .maybeSingle();
  const first = await lookup(cardColumns);
  const { data, error } = first.error?.code === '42703' ? await lookup(legacyCardColumns) : first;
  if (error) throw new Error('Gift details could not load');
  return data as unknown as PublicGift | null;
}

export const detailForViewer = cache(async (id: string) => {
  const user = await currentUser();
  return user ? getGift(id) : publishedDetail(id);
});

export const getGift = cache(async (id: string) => {
  const db = await serverClient();
  if (!db) return null;
  const { data, error } = await db.from('gifts').select(selection).eq('id', id).maybeSingle();
  if (error) throw new Error('Gift details could not load');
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
});
export async function savedGifts(page = 1) {
  const db = await serverClient();
  const user = await currentUser();
  if (!db || !user) return { gifts: [] as GiftCardData[], count: 0, error: false };
  const readPage = (columns: string) =>
    db
      .from('saved_gifts')
      .select('gift_id,gifts!inner(' + columns + ')', { count: 'exact' })
      .eq('user_id', user.id)
      .eq('gifts.moderation_status', 'published')
      .order('created_at', { ascending: false })
      .order('gift_id')
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const first = await readPage(cardColumns);
  const { data, count, error } =
    first.error?.code === '42703' ? await readPage(legacyCardColumns) : first;
  return {
    gifts: (data || []).map((row) => ({
      ...(row as unknown as { gifts: GiftCardData }).gifts,
      saved: true,
    })),
    count: count || 0,
    error: Boolean(error),
  };
}
