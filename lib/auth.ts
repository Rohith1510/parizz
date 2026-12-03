import 'server-only';
import { redirect } from 'next/navigation';
import { currentUser, serverClient } from '@/lib/supabase/server';
export async function requireUser(next = '/account') {
  const user = await currentUser();
  if (!user) redirect('/sign-in?next=' + encodeURIComponent(next));
  return user;
}
export async function isAdmin() {
  const user = await currentUser();
  const db = await serverClient();
  if (!user || !db) return false;
  const { data } = await db
    .from('admin_members')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();
  return Boolean(data);
}
export async function requireAdmin() {
  const user = await requireUser('/admin');
  if (!(await isAdmin())) redirect('/account?notice=admin-only');
  return user;
}
