import type { Metadata } from 'next';
import { PageBoundary } from '@/components/page-boundary';
import { requireUser, isAdmin } from '@/lib/auth';
import { ownProfile, serverClient } from '@/lib/supabase/server';
import { AccountView } from './account-view';
import { accountFinds } from './finds';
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
  const [profile, posts, saved, admin] = await Promise.all([
    ownProfile(),
    accountFinds(),
    db.from('saved_gifts').select('gift_id', { count: 'exact', head: true }).eq('user_id', user.id),
    isAdmin(),
  ]);
  return (
    <AccountView
      name={profile?.name ?? null}
      suggestion={profile?.suggestion}
      posts={posts.data}
      total={posts.count}
      saved={saved.count}
      admin={admin}
      adminOnly={params.notice === 'admin-only'}
    />
  );
}
