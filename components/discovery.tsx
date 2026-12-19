import { PAGE_SIZE } from '@/lib/gifts/queries';
import Link from 'next/link';
import { type Filters, filterUrl, encodeCursor } from '@/lib/domain';
import type { GiftCardData } from '@/lib/database.types';
import { Icon } from './icon';
import { HumScenery } from './hum-scenery';
import { GiftSurprise } from './gift-surprise';
export function DiscoveryHero() {
  return (
    <section className="hum-hero" aria-label="Gifts worth finding">
      <div className="container hum-hero__inner">
        <div className="hum-hero__copy">
          <h1>
            Good gifts.
            <br /> Great little <span className="ink-stroke">finds.</span>
          </h1>
          <p>Find gifts you wouldn’t spot in your usual shops.</p>
          <div className="hum-hero__actions">
            <Link className="btn primary" href="/discover">
              Explore the finds
              <Icon name="forward" size={20} />
            </Link>
          </div>
        </div>
        <GiftSurprise />
      </div>
      <HumScenery />
    </section>
  );
}
export function SearchForm({ filters, base = '/discover' }: { filters: Filters; base?: string }) {
  return (
    <form className="search-form" action={base}>
      <Icon name="search" size={23} />
      <label className="visually-hidden" htmlFor="gift-search">
        Search gifts
      </label>
      <input
        type="search"
        name="q"
        id="gift-search"
        key={filters.q}
        defaultValue={filters.q}
        placeholder="Search gifts"
        maxLength={100}
      />
      {Object.entries(filters)
        .filter(([k, v]) => !['q', 'page', 'cursor', 'direction'].includes(k) && v)
        .map(([key, value]) => (
          <input type="hidden" key={key} name={key} value={value} />
        ))}
      <button className="btn primary small" type="submit">
        Find gifts
      </button>
    </form>
  );
}
export function EmptyState({
  filtered = false,
  error = false,
  base = '/discover',
}: {
  filtered?: boolean;
  error?: boolean;
  base?: string;
}) {
  return (
    <div className="empty-state">
      <div className="empty-symbol">
        <Icon name={filtered ? 'search' : 'gift'} size={34} />
      </div>
      <h2>
        {error
          ? 'Our gift shelf is taking a moment.'
          : filtered
            ? 'A little too specific?'
            : 'The next good find could be yours.'}
      </h2>
      <p>
        {error
          ? 'We couldn’t load the collection. Please try again.'
          : filtered
            ? 'Try a bigger budget or one less filter. A good surprise might be waiting.'
            : 'Our community shelf is just getting started. Share something you’d love to give.'}
      </p>
      <div className="button-row">
        <Link className="btn primary" href={error || filtered ? base : '/share'}>
          {error ? 'Try again' : filtered ? 'See all gifts' : 'Share the first find'}
        </Link>
        {!filtered && !error && (
          <Link href="/preview" className="text-link">
            See an illustrative preview
          </Link>
        )}
      </div>
    </div>
  );
}
export function Pagination({
  count,
  page,
  filters,
  base = '/discover',
  gifts,
  hasNext,
  hasPrevious,
}: {
  count: number;
  page: number;
  filters: Filters;
  base?: string;
  gifts?: GiftCardData[];
  hasNext?: boolean;
  hasPrevious?: boolean;
}) {
  const pages = Math.ceil(count / PAGE_SIZE);
  if ((gifts && !hasNext && !hasPrevious) || (!gifts && pages < 2)) return null;
  const current = gifts && !hasPrevious ? 1 : Math.min(page, pages);
  const previous = gifts ? Boolean(hasPrevious && gifts.length) : page > 1,
    next = gifts ? Boolean(hasNext && gifts.length) : page < pages;
  const previousUrl = filterUrl(
    {
      ...filters,
      page: Math.max(1, current - 1),
      ...(gifts?.length ? { cursor: encodeCursor(gifts[0]), direction: 'previous' as const } : {}),
    },
    base,
  );
  const nextUrl = filterUrl(
    {
      ...filters,
      page: current + 1,
      ...(gifts?.length
        ? { cursor: encodeCursor(gifts[gifts.length - 1]), direction: 'next' as const }
        : {}),
    },
    base,
  );
  return (
    <nav className="pagination gift-pages" aria-label="Gift pages">
      {previous ? (
        <Link
          className="btn secondary small gift-arrow"
          prefetch={false}
          href={previousUrl}
          aria-label="Previous page"
          rel="prev"
        >
          <Icon name="back" />
        </Link>
      ) : (
        <button className="btn small secondary gift-arrow" disabled aria-label="Previous page">
          <Icon name="back" />
        </button>
      )}
      <span className="page-position" aria-current="page">
        Page {current} of {pages}
        <span aria-hidden="true">
          <span style={{ width: (current / pages) * 100 + '%' }} />
        </span>
      </span>
      {next ? (
        <Link
          className="btn primary small gift-arrow"
          prefetch={false}
          href={nextUrl}
          aria-label="Next page"
          rel="next"
        >
          <Icon name="forward" />
        </Link>
      ) : (
        <button className="btn small secondary gift-arrow" disabled aria-label="Next page">
          <Icon name="forward" />
        </button>
      )}
    </nav>
  );
}
