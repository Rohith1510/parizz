import Link from 'next/link';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { parseFilters, filterUrl } from '@/lib/domain';
import { discover } from '@/lib/gifts/queries';
import { DiscoveryHero, EmptyState } from '@/components/discovery';
import { GiftCard } from '@/components/gift-card';
import { HomeCarousel } from '@/components/home-carousel';
import { HowParizzWorks } from '@/components/how-parizz-works';
import { Icon } from '@/components/icon';
import { StructuredData } from '@/components/structured-data';
import { appUrl } from '@/lib/env';
export const metadata = {
  title: 'Thoughtful gift ideas from India',
  alternates: { canonical: '/' },
};
export default function Page(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="page discovery-page hum-discovery-page">
      <StructuredData
        value={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Organization',
              '@id': appUrl() + '/#organization',
              name: 'Parizz',
              url: appUrl(),
              logo: appUrl() + '/Logo.png',
            },
            {
              '@type': 'WebSite',
              name: 'Parizz',
              url: appUrl(),
              publisher: { '@id': appUrl() + '/#organization' },
            },
          ],
        }}
      />
      <DiscoveryHero />
      <div className="container discovery-content">
        <section className="feed-section home-finds">
          <div className="section-heading">
            <div>
              <h2>A few good finds.</h2>
              <p>A little inspiration from the community.</p>
            </div>
          </div>
          <Suspense
            fallback={
              <div className="home-track" role="status" aria-label="Loading community gifts">
                <div className="loading-photo" />
                <div className="loading-photo" />
                <div className="loading-photo" />
                <div className="loading-photo" />
              </div>
            }
          >
            <CommunityGifts searchParams={props.searchParams} />
          </Suspense>
          <Link href="/discover" className="btn primary small browse-gifts">
            Browse all gifts
            <Icon name="forward" size={18} />
          </Link>
        </section>
        <HowParizzWorks embedded />
      </div>
    </div>
  );
}

async function CommunityGifts({ searchParams }: Parameters<typeof Page>[0]) {
  const filters = parseFilters(await searchParams);
  if (
    filters.q ||
    filters.minPrice ||
    filters.budget ||
    filters.interest ||
    filters.recipient ||
    filters.occasion ||
    filters.page > 1 ||
    filters.cursor
  )
    redirect(filterUrl(filters, '/discover'));
  const result = await discover(filters, 8);
  if (!result.gifts.length) return <EmptyState error={result.error} />;
  return (
    <HomeCarousel>
      {result.gifts.map((gift) => (
        <GiftCard key={gift.id} gift={gift} />
      ))}
    </HomeCarousel>
  );
}
