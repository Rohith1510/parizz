'use client';
import { useOptimistic, useState, useSyncExternalStore, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { type Filters, recipients, interests, occasions, label, filterUrl } from '@/lib/domain';
import { Icon } from './icon';
import { GiftSelect } from './gift-select';
import { PriceRange } from './price-range';

const personalFields = [
  { name: 'recipient', title: 'Who’s it for?', shortTitle: 'Recipient', values: recipients },
  { name: 'interest', title: 'Their interests', shortTitle: 'Category', values: interests },
  { name: 'occasion', title: 'The occasion', shortTitle: 'Occasion', values: occasions },
] as const;

const compactQuery = '(max-width: 600px)';
function subscribeToWidth(update: () => void) {
  const media = window.matchMedia(compactQuery);
  media.addEventListener('change', update);
  return () => media.removeEventListener('change', update);
}

export function FilterBar({ filters, base = '/discover' }: { filters: Filters; base?: string }) {
  const router = useRouter();
  const compact = useSyncExternalStore(
    subscribeToWidth,
    () => window.matchMedia(compactQuery).matches,
    () => false,
  );
  const [pending, start] = useTransition();
  const [active, setActive] = useOptimistic(filters);
  const [draft, setDraft] = useState({ source: filters, values: filters });
  const selection = compact || draft.source !== filters ? active : draft.values;
  function apply(next: Filters) {
    start(() => {
      setActive(next);
      router.push(filterUrl({ ...next, page: 1, cursor: '' }, base), { scroll: false });
    });
  }
  const appliedKeys = (['recipient', 'interest', 'occasion', 'q'] as const).filter(
    (key) => active[key],
  );
  return (
    <>
      <PriceRange
        minPrice={active.minPrice}
        budget={active.budget}
        onCommit={(prices) => apply({ ...selection, ...prices })}
      />
      <div className="filter-area">
        <form
          id="personal-filters"
          className="filter-bar"
          action={base}
          aria-busy={pending}
          onSubmit={(e) => {
            e.preventDefault();
            apply(selection);
          }}
        >
          {filters.q && <input name="q" value={filters.q} type="hidden" />}
          {filters.minPrice && <input name="minPrice" value={filters.minPrice} type="hidden" />}
          {filters.budget && <input name="budget" value={filters.budget} type="hidden" />}
          <span className="filter-intro">
            <Icon name="sliders" size={18} />
            Make it personal
          </span>
          {personalFields.map(({ name, title, shortTitle, values }) => (
            <div className="select-wrap" key={name}>
              <GiftSelect
                id={`filter-${name}`}
                name={name}
                title={compact ? shortTitle : title}
                placeholder={compact ? `Any ${shortTitle.toLowerCase()}` : title}
                value={selection[name]}
                options={values.map((value) => ({ value, label: label(value) }))}
                onChange={(value) => {
                  const next = { ...selection, [name]: value };
                  if (compact) apply(next);
                  else setDraft({ source: filters, values: next });
                }}
                disabled={pending && !compact}
                compact={compact}
                hideLabel
              />
            </div>
          ))}
          <button type="submit" className="btn secondary small" disabled={pending}>
            {pending ? 'Finding…' : 'Apply'}
          </button>
        </form>
        {appliedKeys.length > 0 && (
          <div className="active-filters">
            <div className="filter-chips">
              {appliedKeys.map((key) => (
                <Link
                  className="active-filter"
                  key={key}
                  aria-label={'Remove ' + key + ' filter'}
                  href={filterUrl({ ...active, [key]: '', page: 1, cursor: '' }, base)}
                >
                  {key === 'q' ? active.q : label(active[key])}
                  <Icon name="close" size={13} />
                </Link>
              ))}
            </div>
            <Link className="clear-link" href={base}>
              Clear filters
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
