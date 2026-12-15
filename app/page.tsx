import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageBoundary } from '@/components/page-boundary';
import { parseFilters, filterUrl } from '@/lib/domain';
import { discover } from '@/lib/gifts/queries';
import { DiscoveryHero, EmptyState } from '@/components/discovery';
import { GiftCard } from '@/components/gift-card';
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
  const result = await discover(filters);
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
          {result.gifts.length ? (
            <div className="gift-grid">
              {result.gifts.slice(0, 3).map((gift) => (
                <GiftCard key={gift.id} gift={gift} />
              ))}
            </div>
          ) : (
            <EmptyState error={result.error} />
          )}
          <Link href="/discover" className="btn primary small browse-gifts">
            Browse all gifts
            <Icon name="forward" size={18} />
          </Link>
        </section>
        <section className="community-band">
          <div>
            <h2>Found something too good to keep?</h2>
            <p>A thoughtful gift. A tiny shop. Your own lovely creation.</p>
          </div>
          <Link className="btn secondary" href="/share">
            Pass it along
          </Link>
        </section>
      </div>
    </div>
  );
}
