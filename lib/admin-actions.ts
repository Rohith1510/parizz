'use server';
import { z } from 'zod';
import { revalidatePath, updateTag } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { serverClient } from '@/lib/supabase/server';
export async function moderateGift(id: string, status: string) {
  await requireAdmin();
  const parsed = z
    .object({ id: z.uuid(), status: z.enum(['published', 'hidden']) })
    .safeParse({ id, status });
  if (!parsed.success) return { error: 'Invalid moderation request.' };
  const db = await serverClient();
  const { error } = await db!.rpc('moderate_gift', { p_gift: id, p_status: parsed.data.status });
  if (error) return { error: 'Couldn’t change visibility.' };
  revalidatePath('/admin');
  updateTag('public-catalog');
  revalidatePath('/');
  revalidatePath('/gifts/' + id);
  return { success: true };
}
export async function resolveReport(id: string) {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { error: 'Invalid report.' };
  const db = await serverClient();
  if (!db) return { error: 'Admin service is not configured.' };
  const { error } = await db.rpc('resolve_report', { p_report: id });
  if (error) return { error: 'Couldn’t resolve report.' };
  revalidatePath('/admin');
  return { success: true };
}
