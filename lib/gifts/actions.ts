'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { giftInput, safeNext } from '@/lib/domain';
import { currentUser, serverClient } from '@/lib/supabase/server';
import { adminClient } from '@/lib/supabase/admin';
import { limit } from '@/lib/http';

export async function publishGift(raw: unknown, id?: string) {
  const user = await currentUser(),
    db = await serverClient();
  if (!user || !db) return { error: 'Sign in again to publish. Your form is still here.' };
  const parsed = giftInput.safeParse(raw);
  if (!parsed.success)
    return {
      error: parsed.error.issues
        .map((i) => `${i.path.join(' ')}: ${i.message}`)
        .slice(0, 3)
        .join(' '),
    };
  if (id && !z.uuid().safeParse(id).success) return { error: 'Invalid gift.' };
  const gift = parsed.data;
  const admin = adminClient();
  if (!admin) return { error: 'Photo publishing is waiting for service configuration.' };
  if (!id) {
    const { data: existing } = await db
      .from('gifts')
      .select('id')
      .eq('author_id', user.id)
      .eq('submission_key', gift.submission_key)
      .maybeSingle();
    if (existing) return { id: existing.id };
  }
  if (id) {
    const { data: owned } = await db
      .from('gifts')
      .select('id')
      .eq('id', id)
      .eq('author_id', user.id)
      .maybeSingle();
    if (!owned) return { error: 'You can only edit your own finds.' };
  }
  if (!gift.photo_path.startsWith(user.id + '/'))
    return { error: 'Please upload your own photograph.' };
  const { data: objects, error: photoError } = await admin.storage
    .from('gift-photos')
    .list(user.id, { search: gift.photo_path.split('/')[1], limit: 1 });
  if (photoError || !objects?.length)
    return { error: 'Your photo is missing. Please upload it again.' };
  try {
    await limit('edit:' + user.id, 30, 3600);
  } catch {
    return { error: 'Please try again later.' };
  }
  const { submission_key, ...mutable } = gift;
  const result = id
    ? await db
        .from('gifts')
        .update(mutable)
        .eq('id', id)
        .eq('author_id', user.id)
        .select('id')
        .single()
    : await db
        .from('gifts')
        .insert({ ...mutable, submission_key, author_id: user.id })
        .select('id')
        .single();
  if (result.error) {
    if (!id) {
      const { data: existing } = await db
        .from('gifts')
        .select('id')
        .eq('author_id', user.id)
        .eq('submission_key', gift.submission_key)
        .maybeSingle();
      if (existing) return { id: existing.id };
    }
    return {
      error:
        'We couldn’t publish yet. Your details and uploaded photo are saved in this form. Please retry.',
    };
  }
  revalidatePath('/');
  revalidatePath('/account');
  if (id) revalidatePath('/gifts/' + id);
  return { id: result.data.id };
}
export async function toggleSave(giftId: string, wanted: boolean, next: string) {
  if (!z.uuid().safeParse(giftId).success || typeof wanted !== 'boolean')
    return { error: 'Invalid gift.' };
  const user = await currentUser(),
    db = await serverClient();
  if (!user || !db) return { signIn: '/sign-in?next=' + encodeURIComponent(safeNext(next)) };
  try {
    await limit('save:' + user.id, 60, 60);
  } catch {
    return { error: 'Please try again in a minute.' };
  }
  const result = wanted
    ? await db
        .from('saved_gifts')
        .upsert(
          { user_id: user.id, gift_id: giftId },
          { onConflict: 'user_id,gift_id', ignoreDuplicates: true },
        )
        .select('gift_id')
    : await db.from('saved_gifts').delete().eq('user_id', user.id).eq('gift_id', giftId);
  if (result.error) return { error: 'Couldn’t update your saved gifts. Please retry.' };
  revalidatePath('/saved');
  return { saved: wanted };
}
export async function reportGift(giftId: string, reason: string) {
  const valid = z
    .object({
      id: z.uuid(),
      reason: z.enum(['unavailable', 'inappropriate', 'undisclosed-promotion', 'other']),
    })
    .safeParse({ id: giftId, reason });
  if (!valid.success) return { error: 'Choose a report reason.' };
  const user = await currentUser(),
    db = await serverClient();
  if (!user || !db)
    return { signIn: '/sign-in?next=' + encodeURIComponent('/gifts/' + giftId + '#report') };
  const { error } = await db
    .from('reports')
    .insert({ gift_id: giftId, reporter_id: user.id, reason });
  if (error && error.code !== '23505')
    return { error: 'Couldn’t send this report. Please try later.' };
  return { success: true };
}
export async function deleteGift(id: string) {
  const user = await currentUser(),
    db = await serverClient();
  if (!user || !db || !z.uuid().safeParse(id).success)
    return { error: 'Sign in to delete your find.' };
  const { data, error } = await db
    .from('gifts')
    .delete()
    .eq('id', id)
    .eq('author_id', user.id)
    .select('id');
  if (error || !data?.length) return { error: 'Couldn’t delete this find.' };
  revalidatePath('/');
  revalidatePath('/account');
  revalidatePath('/saved');
  return { success: true };
}
