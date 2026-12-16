import type { Metadata } from 'next';
import { PageBoundary } from '@/components/page-boundary';
import { requireUser, isAdmin } from '@/lib/auth';
import { serverClient } from '@/lib/supabase/server';
import { AccountView } from './account-view';
import { parseFilters } from '@/lib/domain';
export const metadata: Metadata = { title: 'Your profile', robots: { index: false } };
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
  const [profile, posts, saved, admin] = await Promise.all([
    db.from('profiles').select('display_name').eq('id', user.id).single(),
    db
      .from('gifts')
      .select(
        'id,title,photo_path,price_paise,price_context,source_name,moderation_status,created_at',
        { count: 'exact' },
      )
      .eq('author_id', user.id)
      .order('created_at', { ascending: false })
      .order('id')
      .range((filters.page - 1) * 20, filters.page * 20 - 1),
    db.from('saved_gifts').select('gift_id', { count: 'exact', head: true }).eq('user_id', user.id),
    isAdmin(),
  ]);
  return (
    <AccountView
      name={profile.data?.display_name ?? null}
      posts={posts.data}
      total={posts.count}
      saved={saved.count}
      admin={admin}
      page={filters.page}
      adminOnly={params.notice === 'admin-only'}
    />
  );
}
