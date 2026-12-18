import type { MetadataRoute } from 'next';
import { cacheLife, cacheTag } from 'next/cache';
import { connection } from 'next/server';
import { appUrl } from '@/lib/env';
import { collections } from '@/lib/gifts/collections';
import { readPublicGifts } from '@/lib/gifts/queries';
import { parseFilters } from '@/lib/domain';
import { publicCatalogClient } from '@/lib/supabase/public';

async function publishedUrls(): Promise<MetadataRoute.Sitemap> {
  'use cache';
  cacheLife({ stale: 0, revalidate: 900, expire: 3600 });
  cacheTag('public-catalog');
  const db = publicCatalogClient();
  const entries: MetadataRoute.Sitemap = [];
  if (!db) return entries;
  let lastId = '';
  while (entries.length < 49000) {
    let query = db
      .from('gifts')
      .select('id,updated_at')
      .eq('moderation_status', 'published')
      .order('id')
      .limit(500);
    if (lastId) query = query.gt('id', lastId);
    const { data, error } = await query;
    if (error) throw new Error('Catalog sitemap unavailable');
    for (const gift of data)
      entries.push({ url: appUrl() + '/gifts/' + gift.id, lastModified: gift.updated_at });
    if (data.length < 500) break;
    lastId = data[data.length - 1].id;
  }
  return entries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const [gifts, guides] = await Promise.all([
    publishedUrls(),
    Promise.all(
      collections.map(async (guide) => {
        const { gifts } = await readPublicGifts(parseFilters(guide.filters));
        return gifts.length ? [{ url: appUrl() + '/collections/' + guide.slug }] : [];
      }),
    ),
  ]);
  return [
    ...['/', '/discover', '/finder', '/about', '/guidelines', '/privacy'].map((path) => ({
      url: appUrl() + path,
    })),
    ...guides.flat(),
    ...gifts,
  ];
}
