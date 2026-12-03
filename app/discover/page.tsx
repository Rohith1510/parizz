import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Discover thoughtful gifts',
  description:
    'Browse unusual gifts by budget, interests, recipient and occasion. Discover finds shared by people and small makers across India.',
};
import { PageBoundary } from '@/components/page-boundary';
import { parseFilters } from '@/lib/domain';
import { discover } from '@/lib/gifts/queries';
import { SearchForm, Budgets, EmptyState, Pagination } from '@/components/discovery';
import { FilterBar } from '@/components/filters';
import { GiftCard } from '@/components/gift-card';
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
    filters.budget ||
    filters.interest ||
    filters.recipient ||
    filters.occasion ||
    filters.page > 1 ||
    filters.cursor,
  );
  const content = (
    <>
      <section aria-label="Find a gift">
        <SearchForm filters={filters} />
        <Budgets filters={filters} />
        <FilterBar filters={filters} />
      </section>
      <section className="feed-section" id="finds">
        <div className="section-heading">
          <div>
            <h2>{filtered ? 'Your kind of finds' : 'Good finds, passed along.'}</h2>
            <p>
              {result.count
                ? `${result.count} ${result.count === 1 ? 'gift' : 'gifts'} from the community`
                : 'Thoughtful things. A story behind each one.'}
            </p>
          </div>
          <span className="sort-label">Curated for a good surprise</span>
        </div>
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
      </section>
    </>
  );
  return (
    <div className="container page discovery-page">
      <div className="page-intro">
        <h1>Discover thoughtful gifts.</h1>
        <p>Good finds from people and small makers. Find something that feels like them.</p>
      </div>
      {content}
    </div>
  );
}
