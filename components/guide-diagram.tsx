'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function GuideDiagram({ embedded, children }: { embedded: boolean; children: ReactNode }) {
  const diagram = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = diagram.current;
    if (!embedded || !node || node.hasAttribute('data-drawn')) return;
    // On a streamed navigation the browser can look for the anchor before it exists.
    if (window.location.hash === '#how-it-works') {
      node.closest('#how-it-works')?.scrollIntoView();
    }
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      node.setAttribute('data-drawn', '');
      observer.disconnect();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [embedded]);

  return (
    <div className="about-diagram" ref={diagram}>
      {children}
    </div>
  );
}
