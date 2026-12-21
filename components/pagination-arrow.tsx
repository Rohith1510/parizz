'use client';

import Link, { useLinkStatus } from 'next/link';
import { useRouter } from 'next/navigation';
import { createContext, useContext, useOptimistic, useTransition, type ReactNode } from 'react';
import { Icon } from './icon';

const ChangePage = createContext<((url: string, page: number) => void) | null>(null);

export function DiscoverFeed({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [loadingPage, setLoadingPage] = useOptimistic<number | null>(null);

  function changePage(url: string, page: number) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    startTransition(() => {
      setLoadingPage(page);
      router.push(url, { scroll: false });
    });
  }

  return (
    <section className="feed-section" id="finds">
      {loadingPage !== null ? (
        <>
          <p className="discover-count page-loading" role="status">
            <span className="gift-page-spinner" aria-hidden="true" />
            Loading page {loadingPage}…
          </p>
          <div className="gift-grid" aria-hidden="true">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="gift-placeholder">
                <div className="gift-photo" />
              </div>
            ))}
          </div>
        </>
      ) : (
        <ChangePage.Provider value={changePage}>{children}</ChangePage.Provider>
      )}
    </section>
  );
}

export function PaginationLink({
  direction,
  href,
  page,
}: {
  direction: 'previous' | 'next';
  href: string;
  page: number;
}) {
  const changePage = useContext(ChangePage);
  const next = direction === 'next';
  return (
    <Link
      className={`btn small gift-arrow ${next ? 'primary' : 'secondary'}`}
      prefetch={false}
      href={href}
      aria-label={next ? 'Next page' : 'Previous page'}
      rel={next ? 'next' : 'prev'}
      onNavigate={(event) => {
        if (!changePage) return;
        event.preventDefault();
        changePage(href, page);
      }}
    >
      <PaginationArrow direction={direction} />
    </Link>
  );
}

function PaginationArrow({ direction }: { direction: 'previous' | 'next' }) {
  const { pending } = useLinkStatus();
  return (
    <>
      {pending ? (
        <span className="gift-page-spinner" aria-hidden="true" />
      ) : (
        <Icon name={direction === 'previous' ? 'back' : 'forward'} />
      )}
      <span role="status" className="visually-hidden">
        {pending ? `Loading ${direction} page…` : ''}
      </span>
    </>
  );
}
