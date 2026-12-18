'use server';
import { z } from 'zod';
import { revalidatePath, updateTag } from 'next/cache';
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
  let existingHasMediaColumns = false;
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
      .select('*')
      .eq('id', id)
      .eq('author_id', user.id)
      .maybeSingle();
    if (!owned) return { error: 'You can only edit your own finds.' };
    existingHasMediaColumns = 'additional_photo_paths' in owned;
  }
  const media = [gift.photo_path, ...gift.additional_photo_paths].map((path) => ({
    path,
    bucket: 'gift-photos',
  }));
  if (gift.video_path) media.push({ path: gift.video_path, bucket: 'gift-videos' });
  if (media.some(({ path }) => !path.startsWith(user.id + '/')))
    return { error: 'Please upload your own photos and video.' };
  try {
    await limit('edit:' + user.id, 30, 3600);
  } catch {
    return { error: 'Please try again later.' };
  }
  const present = await Promise.all(
    media.map(async ({ path, bucket }) => {
      const name = path.split('/')[1];
      const { data, error } = await admin.storage
        .from(bucket)
        .list(user.id, { search: name, limit: 2 });
      return !error && data?.some((object) => object.name === name);
    }),
  );
  if (present.some((exists) => !exists))
    return { error: 'A photo or video is missing. Keep this form open and upload it again.' };
  const { submission_key, ...mutable } = gift;
  const { additional_photo_paths, video_path, ...legacyFields } = mutable;
  // Keep older, single-photo installations usable until the additive migration is applied.
  const fields =
    existingHasMediaColumns || additional_photo_paths.length || video_path ? mutable : legacyFields;
  const result = id
    ? await db
        .from('gifts')
        .update(fields)
        .eq('id', id)
        .eq('author_id', user.id)
        .select('id')
        .single()
    : await db
        .from('gifts')
        .insert({ ...fields, submission_key, author_id: user.id })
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
        result.error.code === 'PGRST204'
          ? 'Publishing needs the latest media migration. Your input is still here; finish Supabase setup and retry.'
          : 'We couldn’t publish yet. Your details and uploaded media are saved in this form. Please retry.',
    };
  }
  updateTag('public-catalog');
  revalidatePath('/');
  revalidatePath('/discover');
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
  revalidatePath('/discover');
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
  updateTag('public-catalog');
  revalidatePath('/');
  revalidatePath('/account');
  revalidatePath('/saved');
  revalidatePath('/discover');
  return { success: true };
}
