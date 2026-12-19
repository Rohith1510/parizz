'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './icon';

export function HomeCarousel({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ previous: false, next: false });

  useEffect(() => {
    const row = track.current!;
    function measure() {
      const previous = row.scrollLeft > 1;
      const next = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
      setEdges((old) =>
        old.previous === previous && old.next === next ? old : { previous, next },
      );
    }
    const resize = new ResizeObserver(measure);
    resize.observe(row);
    row.addEventListener('scroll', measure, { passive: true });
    return () => {
      resize.disconnect();
      row.removeEventListener('scroll', measure);
    };
  }, [children]);

  function move(direction: number) {
    const row = track.current!;
    const [first, second] = row.children;
    if (!second) return;
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    row.scrollBy({ left: direction * step });
  }

  return (
    <>
      {(edges.previous || edges.next) && (
        <div className="home-arrows">
          <button
            className="btn small secondary gift-arrow"
            aria-label="Previous gift"
            disabled={!edges.previous}
            onClick={() => move(-1)}
          >
            <Icon name="back" />
          </button>
          <button
            className="btn small secondary gift-arrow"
            aria-label="Next gift"
            disabled={!edges.next}
            onClick={() => move(1)}
          >
            <Icon name="forward" />
          </button>
        </div>
      )}
      <div ref={track} role="region" aria-label="Community finds" className="home-track">
        {children}
      </div>
    </>
  );
}
