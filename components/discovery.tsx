import Link from 'next/link';
import type { Filters } from '@/lib/domain';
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
