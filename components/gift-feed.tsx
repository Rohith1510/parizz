'use client';

import { useEffect, useRef, useState } from 'react';
import type { GiftCardData } from '@/lib/database.types';
import { filterUrl, type Filters } from '@/lib/domain';
import { GiftCard } from './gift-card';
import { Icon } from './icon';
import './gift-feed.css';

type Batch = { gifts: GiftCardData[]; next: string | null };

export function GiftFeed({
  initial,
  filters,
  source,
}: {
  initial: Batch & { count: number };
  filters: Filters;
  source: 'discover' | 'finder' | 'saved';
}) {
  const [extra, setExtra] = useState<Batch | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const request = useRef<AbortController | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const focusIndex = useRef<number | null>(null);
  const next = (extra ?? initial).next;
  const saved = source === 'saved';

  // A server refresh after unsaving can move an appended item into the first batch.
  const cards = new Map(initial.gifts.map((gift) => [gift.id, gift]));
  for (const gift of extra?.gifts ?? []) if (!cards.has(gift.id)) cards.set(gift.id, gift);
  const shown = cards.size;
  const total = next && initial.count > shown ? initial.count : null;

  useEffect(
    () => () => {
      request.current?.abort();
    },
    [],
  );

  useEffect(() => {
    if (focusIndex.current === null) return;
    const card = grid.current?.children[focusIndex.current];
    card?.querySelector('a')?.focus({ preventScroll: true });
    focusIndex.current = null;
  }, [extra]);

  async function loadMore(button: HTMLButtonElement) {
    if (!next || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setFailed(false);
    const timeout = window.setTimeout(() => controller.abort('timeout'), 15000);
    try {
      const url = filterUrl({ ...filters, page: 1, cursor: next, direction: 'next' }, '/api/gifts');
      const response = await fetch(saved ? url + '&saved=1' : url, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('Could not load gifts');
      const batch: Batch = await response.json();
      if (button.matches(':focus-visible')) focusIndex.current = shown;
      setExtra((previous) => ({
        gifts: [...(previous?.gifts ?? []), ...batch.gifts],
        next: batch.next,
      }));
    } catch {
      if (!controller.signal.aborted || controller.signal.reason === 'timeout') setFailed(true);
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setPending(false);
      }
    }
  }

  function updateSaved(id: string, value: boolean) {
    setExtra(
      (previous) =>
        previous && {
          ...previous,
          gifts:
            saved && !value
              ? previous.gifts.filter((gift) => gift.id !== id)
              : previous.gifts.map((gift) => (gift.id === id ? { ...gift, saved: value } : gift)),
        },
    );
  }

  return (
    <>
      <div ref={grid} className="gift-grid gift-feed">
        {Array.from(cards.values(), (gift, index) => (
          <GiftCard
            key={gift.id}
            gift={gift}
            priority={index < 2}
            appended={index >= initial.gifts.length}
            relevance={source === 'finder'}
            onSavedChange={updateSaved}
          />
        ))}
      </div>
      {(next || extra) && (
        <div className="gift-more">
          <div className="gift-progress" role="status">
            {total
              ? `${shown} of ${total} gifts`
              : next
                ? `${shown} gifts shown`
                : `All ${shown} gifts shown`}
            <span aria-hidden="true">
              <span style={{ width: (total ? (shown / total) * 100 : 100) + '%' }} />
            </span>
          </div>
          {next && (
            <button
              type="button"
              className="btn primary"
              aria-busy={pending}
              aria-disabled={pending}
              onClick={(event) => loadMore(event.currentTarget)}
            >
              {pending ? 'Loading gifts…' : failed ? 'Try again' : 'Show more gifts'}
              {pending ? (
                <span className="gift-page-spinner" aria-hidden="true" />
              ) : (
                <Icon name="chevron" />
              )}
            </button>
          )}
          {failed && <p role="alert">Couldn’t load more gifts. Please try again.</p>}
        </div>
      )}
    </>
  );
}
