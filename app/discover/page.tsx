import type { Metadata } from 'next';
export async function generateMetadata({
  searchParams,
}: Parameters<typeof DiscoverPage>[0]): Promise<Metadata> {
  return {
    alternates: { canonical: '/discover' },
    robots: {
      index: !Object.keys(await searchParams).some((key) =>
        ['q', 'occasion', 'interest', 'recipient', 'minPrice', 'budget', 'page', 'cursor'].includes(
          key,
        ),
      ),
    },
    title: 'Discover thoughtful gifts',
    description:
      'Browse unusual gifts by budget, interests, recipient and occasion. Discover finds shared by people and small makers across India.',
  };
}
import { PageBoundary } from '@/components/page-boundary';
import { parseFilters } from '@/lib/domain';
import { discover } from '@/lib/gifts/queries';
import { SearchForm, EmptyState, Pagination } from '@/components/discovery';
import { FilterBar } from '@/components/filters';
import { DiscoveryToolbar } from '@/components/discovery-toolbar';
import { GiftCard } from '@/components/gift-card';
import { DiscoverFeed } from '@/components/pagination-arrow';
export default function Page(props: Parameters<typeof DiscoverPage>[0]) {
  return (
    <PageBoundary>
      <DiscoverPage {...props} />
    </PageBoundary>
  );
}
async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseFilters(await searchParams);
  const result = await discover(filters);
  const filtered = Boolean(
    filters.q ||
    filters.minPrice ||
    filters.budget ||
    filters.interest ||
    filters.recipient ||
    filters.occasion ||
    filters.page > 1 ||
    filters.cursor,
  );
  return (
    <section aria-label="Find a gift" className="container page discovery-page discover-results">
      <DiscoveryToolbar search={<SearchForm filters={filters} />}>
        <FilterBar filters={filters} />
      </DiscoveryToolbar>
      <DiscoverFeed>
        <h2 className="visually-hidden">{filtered ? 'Your kind of finds' : 'Community gifts'}</h2>
        {result.count > 0 && (
          <p className="discover-count" role="status">
            {result.count} {result.count === 1 ? 'gift' : 'gifts'} from the community
          </p>
        )}
        {result.gifts.length ? (
          <div className="gift-grid">
            {result.gifts.map((gift, i) => (
              <GiftCard gift={gift} key={gift.id} priority={i < 2} />
            ))}
          </div>
        ) : (
          <EmptyState filtered={filtered} error={result.error} />
        )}
        <Pagination
          count={result.count}
          page={filters.page}
          filters={filters}
          gifts={result.gifts}
          hasNext={result.hasNext}
          hasPrevious={result.hasPrevious}
        />
      </DiscoverFeed>
    </section>
  );
}
