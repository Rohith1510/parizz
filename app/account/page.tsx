import type { Metadata } from 'next';
import { PageBoundary } from '@/components/page-boundary';
import Link from 'next/link';
import { requireUser, isAdmin } from '@/lib/auth';
import { serverClient } from '@/lib/supabase/server';
import { signOut } from '@/lib/auth-actions';
import { ProfileForm } from '@/components/profile-form';
import { dateLabel, parseFilters, filterUrl } from '@/lib/domain';
export const metadata: Metadata = { title: 'Your little corner', robots: { index: false } };
export default function Page(props: Parameters<typeof AccountPage>[0]) {
  return (
    <PageBoundary>
      <AccountPage {...props} />
    </PageBoundary>
  );
}
async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser('/account'),
    db = (await serverClient())!;
  const params = await searchParams;
  const filters = parseFilters(params);
  const [profile, posts, admin] = await Promise.all([
    db.from('profiles').select('display_name').eq('id', user.id).single(),
    db
      .from('gifts')
      .select('id,title,moderation_status,created_at', { count: 'exact' })
      .eq('author_id', user.id)
      .order('created_at', { ascending: false })
      .order('id')
      .range((filters.page - 1) * 20, filters.page * 20 - 1),
    isAdmin(),
  ]);
  return (
    <div className="container page account-page">
      <div className="page-intro">
        <h1>Your little corner.</h1>
        <p>The finds you’ve passed along, and the stories behind them.</p>
      </div>
      {params.notice === 'admin-only' && (
        <p className="form-notice">These tools are available to Parizz administrators only.</p>
      )}
      <div className="account-toolbar">
        <ProfileForm name={profile.data?.display_name || 'Gift explorer'} />
        <form action={signOut}>
          <button className="text-button">Sign out</button>
        </form>
        {admin && (
          <Link className="btn secondary small" href="/admin">
            Open admin tools
          </Link>
        )}
      </div>
      <section>
        <div className="section-heading">
          <h2>Your contributions</h2>
          <Link className="btn primary small" href="/share">
            Share a find
          </Link>
        </div>
        {posts.error ? (
          <p role="alert">We couldn’t load your finds. Please refresh.</p>
        ) : posts.data?.length ? (
          <div className="contribution-list">
            {posts.data.map((gift) => (
              <div className="contribution-row" key={gift.id}>
                <div>
                  <Link href={'/gifts/' + gift.id}>{gift.title}</Link>
                  <p>
                    {dateLabel(gift.created_at)}
                    <span className="status-pill">{gift.moderation_status}</span>
                  </p>
                </div>
                <Link className="text-link" href={'/gifts/' + gift.id + '/edit'}>
                  Edit
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>Something caught your eye?</h2>
            <p>
              Your first find belongs here. Share a product, a gift you gave, or something you made.
            </p>
            <Link className="text-link" href="/share">
              Share your first find
            </Link>
          </div>
        )}
        {(posts.count || 0) > 20 && (
          <nav className="pagination" aria-label="Contribution pages">
            {filters.page > 1 ? (
              <Link href={filterUrl({ page: filters.page - 1 }, '/account')}>Previous</Link>
            ) : (
              <span />
            )}
            <span>Page {filters.page}</span>
            {filters.page * 20 < (posts.count || 0) && (
              <Link href={filterUrl({ page: filters.page + 1 }, '/account')}>Next page</Link>
            )}
          </nav>
        )}
      </section>
    </div>
  );
}
