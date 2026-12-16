import type { Metadata } from 'next';
import { PageBoundary } from '@/components/page-boundary';
import Link from 'next/link';
import { currentUser } from '@/lib/supabase/server';
import { savedGifts } from '@/lib/gifts/queries';
import { GiftCard } from '@/components/gift-card';
import { parseFilters } from '@/lib/domain';
import { Pagination } from '@/components/discovery';
import { Icon } from '@/components/icon';
export const metadata: Metadata = { title: 'Your saved gifts', robots: { index: false } };
export default function Page(props: Parameters<typeof SavedPage>[0]) {
  return (
    <PageBoundary>
      <SavedPage {...props} />
    </PageBoundary>
  );
}
async function SavedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await currentUser(),
    filters = parseFilters(await searchParams);
  const result = user ? await savedGifts(filters.page) : null;
  return (
    <div className="container page">
      <div className="page-intro">
        <h1>
          The good ones, kept <span className="ink-stroke">close.</span>
        </h1>
        <p>Your little collection of “they’d love that”.</p>
      </div>
      {!user ? (
        <div className="empty-state">
          <div className="empty-symbol">
            <Icon name="heart" size={34} />
          </div>
          <h2>A place for your thoughtful maybes.</h2>
          <p>Sign in to keep your finds together, ready for the next birthday.</p>
          <Link className="btn primary" href="/sign-in?next=%2Fsaved">
            Sign in to save gifts
          </Link>
        </div>
      ) : result?.error ? (
        <div className="empty-state">
          <h2>Couldn’t open your collection.</h2>
          <Link href="/saved" className="btn secondary">
            Try again
          </Link>
        </div>
      ) : result?.gifts.length ? (
        <>
          <div className="gift-grid">
            {result.gifts.map((gift) => (
              <GiftCard key={gift.id} gift={gift} />
            ))}
          </div>
          <Pagination count={result.count} page={filters.page} filters={filters} base="/saved" />
        </>
      ) : (
        <div className="empty-state">
          <div className="empty-symbol">
            <Icon name="heart" size={34} />
          </div>
          <h2>Make room for a good surprise.</h2>
          <p>
            Tap the heart on a find. It’ll be here when you need it. Unavailable and hidden gifts
            won’t appear.
          </p>
          <Link href="/discover" className="btn primary">
            Find something to save
          </Link>
        </div>
      )}
    </div>
  );
}
