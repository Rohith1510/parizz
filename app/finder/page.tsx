import type { Metadata } from 'next';
import { PageBoundary } from '@/components/page-boundary';
import Link from 'next/link';
import { Finder } from '@/components/finder';
import { parseFilters, filterUrl } from '@/lib/domain';
import { discover } from '@/lib/gifts/queries';
import { FilterBar } from '@/components/filters';
import { EmptyState } from '@/components/discovery';
import { GiftFeed } from '@/components/gift-feed';
import { Icon } from '@/components/icon';
export async function generateMetadata({
  searchParams,
}: Parameters<typeof FinderPage>[0]): Promise<Metadata> {
  return {
    title: 'Find their gift',
    alternates: { canonical: '/finder' },
    robots: { index: !Object.keys(await searchParams).length },
  };
}
export default function Page(props: Parameters<typeof FinderPage>[0]) {
  return (
    <PageBoundary>
      <FinderPage {...props} />
    </PageBoundary>
  );
}
async function FinderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const showResults = Boolean(
    params.results ||
    filters.recipient ||
    filters.interest ||
    filters.minPrice ||
    filters.budget ||
    filters.occasion,
  );
  if (!showResults)
    return (
      <div className="container page finder-page">
        <div className="page-intro">
          <Link className="back-link" href="/discover">
            <Icon name="back" size={17} />
            Back to discovery
          </Link>
          <h1>A good gift starts with them.</h1>
          <p>Three little questions. Finds that feel personal.</p>
        </div>
        <Finder />
      </div>
    );
  const result = await discover(filters);
  return (
    <div className="container page">
      <div className="page-intro">
        <Link href="/finder" className="text-link">
          Start again
        </Link>
        <h1>A few things that feel like them.</h1>
        <p>Matches come from real tags and details shared with each find.</p>
      </div>
      <FilterBar filters={filters} base="/finder" />
      <section className="feed-section">
        <div className="section-heading">
          <h2>
            {result.count}{' '}
            {result.count === 1 ? 'thoughtful possibility' : 'thoughtful possibilities'}
          </h2>
        </div>
        {result.gifts.length ? (
          <GiftFeed key={filterUrl(filters)} initial={result} filters={filters} source="finder" />
        ) : (
          <EmptyState filtered error={result.error} base="/finder" />
        )}
      </section>
    </div>
  );
}
