import Link from 'next/link';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { PageBoundary } from '@/components/page-boundary';
import { parseFilters, filterUrl, type Filters } from '@/lib/domain';
import { discover } from '@/lib/gifts/queries';
import { DiscoveryHero, EmptyState } from '@/components/discovery';
import { GiftCard } from '@/components/gift-card';
import { HowParizzWorks } from '@/components/how-parizz-works';
import { Icon } from '@/components/icon';
export default function Page(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <PageBoundary>
      <Home {...props} />
    </PageBoundary>
  );
}
async function Home({ searchParams }: Parameters<typeof Page>[0]) {
  const filters = parseFilters(await searchParams);
  if (
    filters.q ||
    filters.budget ||
    filters.interest ||
    filters.recipient ||
    filters.occasion ||
    filters.page > 1 ||
    filters.cursor
  )
    redirect(filterUrl(filters, '/discover'));
  return (
    <div className="page discovery-page hum-discovery-page">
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
              <div className="gift-grid" role="status" aria-label="Loading community gifts">
                <div className="loading-photo" />
                <div className="loading-photo" />
                <div className="loading-photo" />
              </div>
            }
          >
            <CommunityGifts filters={filters} />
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

async function CommunityGifts({ filters }: { filters: Filters }) {
  const result = await discover(filters);
  if (!result.gifts.length) return <EmptyState error={result.error} />;
  return (
    <div className="gift-grid">
      {result.gifts.slice(0, 3).map((gift) => (
        <GiftCard key={gift.id} gift={gift} />
      ))}
    </div>
  );
}
