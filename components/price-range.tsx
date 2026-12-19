'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { priceSteps, type Filters } from '@/lib/domain';
import './price-range.css';

type Prices = Pick<Filters, 'minPrice' | 'budget'>;
type Range = [number, number];
const last = priceSteps.length;
const money = (index: number) =>
  index === last ? 'No limit' : '₹' + priceSteps[index].toLocaleString('en-IN');

export function PriceRange({
  minPrice,
  budget,
  onCommit,
}: Prices & {
  onCommit: (prices: Prices) => void;
}) {
  const applied: Range = [
    priceSteps.indexOf(Number(minPrice)),
    budget ? priceSteps.indexOf(Number(budget)) : last,
  ];
  const [draft, setDraft] = useState<Range | null>(null);
  const [low, high] = draft ?? applied;
  const drag = useRef<{ which: number; origin: number; unit: number } | null>(null);

  function commit([start, end]: Range) {
    setDraft(null);
    if (start === applied[0] && end === applied[1]) return;
    onCommit({
      minPrice: start ? String(priceSteps[start]) : '',
      budget: end === last ? '' : String(priceSteps[end]),
    });
  }

  function change(which: number, value: number): Range {
    return which === 0 ? [Math.min(value, high - 1), high] : [low, Math.max(value, low + 1)];
  }

  // The thumbs have separate lanes so even neighbouring prices remain easy to grab.
  function beginDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    const bar = event.currentTarget;
    const { left, width } = bar.getBoundingClientRect();
    const gap = bar.clientHeight / 2;
    const unit = (width - gap * 2) / last;
    const x = event.clientX - left - gap / 2;
    const which = x < ((low + high) * unit + gap) / 2 ? 0 : 1;
    // Grabbing the edge of a thumb should not nudge its value.
    const offset = x - which * gap - (which ? high : low) * unit;
    const origin = left + gap / 2 + which * gap + (Math.abs(offset) <= gap / 2 ? offset : 0);
    drag.current = { which, origin, unit };
    bar.setPointerCapture(event.pointerId);
    bar.querySelectorAll('input')[which].focus({ preventScroll: true });
    updateDrag(event);
  }

  function updateDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !event.isPrimary) return;
    const { which, origin, unit } = drag.current;
    const index = Math.round((event.clientX - origin) / unit);
    setDraft(change(which, Math.max(0, Math.min(last, index))));
  }

  return (
    <div className="price-range" role="group" aria-label="Price range">
      <div className="price-caption">
        <span>Price range</span>
        <strong>
          {low === 0 && high === last
            ? 'All prices'
            : high === last
              ? money(low) + '+'
              : money(low) + ' – ' + money(high)}
        </strong>
        {(minPrice || budget) && (
          <button type="button" onClick={() => commit([0, last])} aria-label="Reset price range">
            Reset
          </button>
        )}
      </div>
      <div
        className="price-track"
        onPointerDown={beginDrag}
        onPointerMove={updateDrag}
        onPointerUp={(event) => {
          if (drag.current === null || !event.isPrimary) return;
          if (draft) commit(draft);
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDraft(null);
        }}
      >
        <div className="price-rail">
          <div
            className="price-fill"
            style={{ left: (low / last) * 100 + '%', right: (1 - high / last) * 100 + '%' }}
          />
          {[low, high].map((value, i) => (
            <input
              key={i}
              type="range"
              min={i ? low + 1 : 0}
              max={i ? last : high - 1}
              aria-label={i ? 'Maximum price' : 'Minimum price'}
              aria-valuetext={money(value)}
              value={value}
              style={{ left: (value / last) * 100 + '%' }}
              onChange={(event) => commit(change(i, event.target.valueAsNumber))}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
