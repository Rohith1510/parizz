'use server';
import { z } from 'zod';
import { redirect } from 'next/navigation';
import { revalidatePath, updateTag } from 'next/cache';
import { serverClient, currentUser } from '@/lib/supabase/server';
import { safeNext } from '@/lib/domain';
import { displayName, nameError } from '@/lib/display-name';
import { limit } from '@/lib/http';
import { createHash } from 'node:crypto';
import { requestRateIdentity } from '@/lib/rate-limit-identity';
import { appUrl } from '@/lib/env';
import { createSocialSignIn, socialSignInInput } from '@/lib/social-auth';

export async function authenticateWithProvider(input: unknown) {
  const parsed = socialSignInInput.safeParse(input);
  if (!parsed.success) return { error: 'Choose Google to continue.' };
  const db = await serverClient();
  if (!db) return { error: 'Sign-in is not configured yet.' };
  const identity = await requestRateIdentity();
  if (!identity) return { error: 'Please enable cookies and try again.' };
  try {
    await limit('social-auth:' + identity, 12, 900);
  } catch {
    return { error: 'Too many attempts. Please wait before trying again.' };
  }
  return createSocialSignIn(db, parsed.data);
}

export async function authenticate(input: {
  mode: 'login' | 'signup' | 'forgot' | 'reset';
  name?: string;
  email: string;
  password: string;
  next: string;
}) {
  const parsed = z
    .object({
      mode: z.enum(['login', 'signup', 'forgot', 'reset']),
      email: z.email().max(254),
      password: z.string().max(128),
      next: z.string().max(2048),
    })
    .safeParse(input);
  if (!parsed.success) return { error: 'Check your email and password and try again.' };
  const { mode, email, password, next } = parsed.data;
  const name = mode === 'signup' ? displayName.safeParse(input.name) : null;
  if (name && !name.success) return { error: nameError };
  if (mode !== 'forgot' && password.length < (mode === 'login' ? 1 : 8))
    return {
      error:
        mode === 'login' ? 'Enter your password.' : 'Use at least 8 characters for your password.',
    };
  const db = await serverClient();
  if (!db) return { error: 'Sign-in is not configured yet.' };
  const identity = await requestRateIdentity();
  if (!identity) return { error: 'Please enable cookies and try again.' };
  try {
    await limit('password-auth:' + identity, 12, 900);
    await limit(
      'password-email:' + createHash('sha256').update(email.toLowerCase()).digest('hex'),
      mode === 'forgot' ? 4 : 12,
      900,
    );
  } catch {
    return { error: 'Too many attempts. Please wait before trying again.' };
  }
  const destination = safeNext(next);
  if (mode === 'forgot') {
    const { error } = await db.auth.resetPasswordForEmail(email, {
      redirectTo: appUrl() + '/auth/confirm?flow=recovery&next=' + encodeURIComponent(destination),
    });
    if (error) return { error: 'Could not send a reset link. Please try again later.' };
    return {
      message:
        'If an account exists for this email, a password reset link will arrive shortly. Check your inbox and spam folder.',
    };
  }
  if (mode === 'reset') {
    if (!(await currentUser()))
      return { error: 'Open the latest password reset link from your email first.' };
    const { error } = await db.auth.updateUser({ password });
    if (error)
      return {
        error:
          'Could not update your password. Use a different password or request a fresh reset link.',
      };
  } else if (mode === 'signup') {
    const { data, error } = await db.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name?.data },
        emailRedirectTo: appUrl() + '/auth/confirm?next=' + encodeURIComponent(destination),
      },
    });
    if (error)
      return {
        error:
          'Could not create an account. Try signing in if you already have one, or use a stronger password.',
      };
    if (!data.session)
      return {
        message: 'Check your email to confirm your account, then sign in with your password.',
      };
  } else {
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error)
      return {
        error:
          error.code === 'email_not_confirmed'
            ? 'Confirm your email first, then sign in again.'
            : 'Email or password is incorrect. Try again or reset your password.',
      };
  }
  revalidatePath('/', 'layout');
  return { destination };
}

export async function signOut() {
  const db = await serverClient();
  if (db) await db.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/');
}
export async function updateProfile(name: string, firstNameSetup = false) {
  const parsed = displayName.safeParse(name);
  if (!parsed.success) return { error: nameError };
  const user = await currentUser(),
    db = await serverClient();
  if (!user || !db) return { error: 'Please sign in again.' };
  let query = db
    .from('profiles')
    .update({ display_name: parsed.data, name_pending: false })
    .eq('id', user.id);
  // A stale first-time form must not overwrite a name saved in another tab.
  if (firstNameSetup) query = query.eq('name_pending', true);
  const { error } = await query;
  if (error) return { error: 'Couldn’t update your name.' };
  updateTag('public-catalog');
  revalidatePath('/account');
  revalidatePath('/share');
  return { success: true };
}
