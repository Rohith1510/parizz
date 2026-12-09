'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { type Filters, recipients, interests, occasions, label, filterUrl } from '@/lib/domain';
import { Icon } from './icon';
import { GiftSelect } from './gift-select';

function PersonalFilter({
  name,
  title,
  values,
  value,
  disabled,
}: {
  name: string;
  title: string;
  values: readonly string[];
  value: string;
  disabled: boolean;
}) {
  const [selected, setSelected] = useState(value);
  return (
    <div className="select-wrap">
      <GiftSelect
        id={`filter-${name}`}
        name={name}
        title={title}
        placeholder={title}
        value={selected}
        options={values.map((value) => ({ value, label: label(value) }))}
        onChange={setSelected}
        disabled={disabled}
        hideLabel
      />
    </div>
  );
}

export function FilterBar({ filters, base = '/discover' }: { filters: Filters; base?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false),
    [pending, start] = useTransition();
  const filtered = Boolean(
    filters.q || filters.recipient || filters.interest || filters.occasion || filters.budget,
  );
  return (
    <div className="filter-area" data-open={open}>
      <button
        className="mobile-filter-toggle"
        type="button"
        aria-expanded={open}
        aria-controls="personal-filters"
        onClick={() => setOpen(!open)}
      >
        <Icon name="sliders" size={18} />
        Make it personal
        <Icon name="chevron" size={16} />
      </button>
      <noscript>
        <style>
          {'.filter-bar{display:flex!important}.mobile-filter-toggle{display:none!important}'}
        </style>
      </noscript>
      <form
        id="personal-filters"
        className="filter-bar"
        action={base}
        aria-busy={pending}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          start(() =>
            router.push(
              filterUrl({ ...filters, ...Object.fromEntries(data), page: 1, cursor: '' }, base),
            ),
          );
        }}
      >
        {filters.q && <input name="q" value={filters.q} type="hidden" />}
        {filters.budget && <input name="budget" value={filters.budget} type="hidden" />}
        <span className="filter-intro">
          <Icon name="sliders" size={18} />
          Make it personal
        </span>
        {[
          { name: 'recipient', title: 'Who’s it for?', values: recipients },
          { name: 'interest', title: 'Their interests', values: interests },
          { name: 'occasion', title: 'The occasion', values: occasions },
        ].map((field) => (
          <PersonalFilter
            key={field.name + filters[field.name as keyof Filters]}
            name={field.name}
            title={field.title}
            values={field.values}
            value={String(filters[field.name as keyof Filters] || '')}
            disabled={pending}
          />
        ))}
        <button type="submit" className="btn secondary small" disabled={pending}>
          {pending ? 'Finding…' : 'Apply'}
        </button>
      </form>
      {filtered && (
        <div className="active-filters">
          {(['q', 'budget', 'recipient', 'interest', 'occasion'] as const)
            .filter((k) => filters[k])
            .map((key) => (
              <Link
                className="active-filter"
                key={key}
                aria-label={'Remove ' + key + ' filter'}
                href={filterUrl({ ...filters, [key]: '', page: 1, cursor: '' }, base)}
              >
                {key === 'budget'
                  ? 'Under ₹' + Number(filters[key]).toLocaleString('en-IN')
                  : label(filters[key])}
                <Icon name="close" size={13} />
              </Link>
            ))}
          <Link className="clear-link" href={base}>
            Clear filters
          </Link>
        </div>
      )}
    </div>
  );
}
