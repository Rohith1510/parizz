import Link from 'next/link';
import { type Filters, filterUrl, encodeCursor } from '@/lib/domain';
import type { GiftWithAuthor } from '@/lib/database.types';
import { Icon } from './icon';
import { HumScenery } from './hum-scenery';
import { GiftSurprise } from './gift-surprise';
export function DiscoveryHero({ gift }: { gift?: GiftWithAuthor }) {
  const surprise = gift
    ? {
        href: (gift.preview ? '/preview/' : '/gifts/') + gift.id,
        linkLabel: gift.preview ? 'Explore this sample find' : 'Discover a community find',
      }
    : {
        href: '/discover?interest=art',
        linkLabel: 'Explore creative gifts',
      };
  return (
    <section className="hum-hero" aria-label="Gifts worth finding">
      <div className="container hum-hero__inner">
        <div className="hum-hero__copy">
          <h1>
            Good gifts.
            <br /> Great little finds.
          </h1>
          <p>Find gifts you wouldn’t spot in your usual shops.</p>
          <div className="hum-hero__actions">
            <Link className="btn primary" href="/finder">
              Find their gift
            </Link>
            <Link className="btn secondary" href="/discover">
              Explore the finds
            </Link>
          </div>
        </div>
        <GiftSurprise gift={surprise} />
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
        placeholder="Something for a coffee person?"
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
export function Budgets({ filters, base = '/discover' }: { filters: Filters; base?: string }) {
  return (
    <div className="budget-row">
      <span>A little budget goes a long way</span>
      <div className="pill-row" aria-label="Budget">
        <Link
          className={'pill ' + (!filters.budget ? 'selected' : '')}
          href={filterUrl({ ...filters, budget: '', page: 1, cursor: '' }, base)}
          aria-current={!filters.budget ? 'page' : undefined}
        >
          All prices
        </Link>
        {(['500', '1000', '2000'] as const).map((v) => (
          <Link
            aria-label={'Under ₹' + Number(v).toLocaleString('en-IN')}
            className={'pill ' + (filters.budget === v ? 'selected' : '')}
            href={filterUrl({ ...filters, budget: v, page: 1, cursor: '' }, base)}
            key={v}
            aria-current={filters.budget === v ? 'page' : undefined}
          >
            <span className="budget-under">Under&nbsp;</span>₹{Number(v).toLocaleString('en-IN')}
          </Link>
        ))}
      </div>
    </div>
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
  gifts?: GiftWithAuthor[];
  hasNext?: boolean;
  hasPrevious?: boolean;
}) {
  const pages = Math.ceil(count / 12);
  if ((gifts && !hasNext && !hasPrevious) || (!gifts && pages < 2)) return null;
  const previous = gifts ? Boolean(hasPrevious && gifts.length) : page > 1,
    next = gifts ? Boolean(hasNext && gifts.length) : page < pages;
  const previousUrl = filterUrl(
    {
      ...filters,
      page: Math.max(1, page - 1),
      ...(gifts?.length ? { cursor: encodeCursor(gifts[0]), direction: 'previous' as const } : {}),
    },
    base,
  );
  const nextUrl = filterUrl(
    {
      ...filters,
      page: page + 1,
      ...(gifts?.length
        ? { cursor: encodeCursor(gifts[gifts.length - 1]), direction: 'next' as const }
        : {}),
    },
    base,
  );
  return (
    <nav className="pagination" aria-label="Gift pages">
      {previous ? (
        <Link className="btn secondary small" href={previousUrl}>
          Previous
        </Link>
      ) : (
        <span />
      )}
      <span>
        {gifts
          ? `${count} published ${count === 1 ? 'gift' : 'gifts'}`
          : `Page ${page} of ${pages}`}
      </span>
      {next ? (
        <Link className="btn secondary small" href={nextUrl}>
          Next page
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
