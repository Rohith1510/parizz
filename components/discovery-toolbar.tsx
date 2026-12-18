'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './icon';
import './discovery-toolbar.css';

export function DiscoveryToolbar({
  search,
  budgets,
  children,
}: {
  search: ReactNode;
  budgets: ReactNode;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const heading = useRef<HTMLDivElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const intro = heading.current;
    const bar = toolbar.current;
    if (!intro || !bar) return;

    let hideAfter = 0;
    let lastY = window.scrollY;
    const measure = () => {
      // Only slide away once gifts can fill the space behind the entire bar.
      hideAfter = intro.getBoundingClientRect().bottom + window.scrollY + bar.offsetHeight;
    };
    // Ignore small direction changes in trackpad and touch momentum.
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      if (y < hideAfter) {
        if (bar.dataset.direction) delete bar.dataset.direction;
      } else {
        if (Math.abs(y - lastY) < 8) return;
        const direction = y < lastY ? 'up' : 'down';
        if (bar.dataset.direction !== direction) bar.dataset.direction = direction;
      }
      lastY = y;
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(intro);
    resize.observe(bar);
    window.addEventListener('scroll', onScroll, { passive: true });
    // The initial streamed page can be scrolled before this component hydrates.
    if (lastY >= hideAfter) bar.dataset.direction = 'down';
    return () => {
      window.removeEventListener('scroll', onScroll);
      resize.disconnect();
    };
  }, []);

  return (
    <>
      <div className="discover-heading" ref={heading}>
        <h1>
          Discover thoughtful <span className="ink-stroke">gifts.</span>
        </h1>
        {search}
      </div>
      <div className="discover-toolbar" ref={toolbar}>
        {budgets}
        <button
          type="button"
          className="discover-refine"
          aria-label={expanded ? 'Fewer filters' : 'More filters'}
          aria-controls="personal-filters"
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
        >
          <Icon name="sliders" size={26} />
        </button>
        {children}
      </div>
    </>
  );
}
