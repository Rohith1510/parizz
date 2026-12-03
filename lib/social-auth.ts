import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/lib/database.types';
import { authProviders, providerNames } from '@/lib/auth-providers';
import { publicConfig, appUrl } from '@/lib/env';
import { safeNext } from '@/lib/domain';

export const socialSignInInput = z.object({
  provider: z.enum(authProviders),
  next: z.string().max(2048),
});

export function oauthCallbackUrl(next: string) {
  const callback = new URL('/auth/confirm', appUrl());
  callback.searchParams.set('flow', 'oauth');
  callback.searchParams.set('next', safeNext(next));
  return callback.toString();
}

export async function createSocialSignIn(
  db: SupabaseClient<Database>,
  input: unknown,
): Promise<{ url: string } | { error: string }> {
  const parsed = socialSignInInput.safeParse(input);
  if (!parsed.success) return { error: 'Choose Google, Facebook or Apple to continue.' };
  const { provider, next } = parsed.data;
  const { url, key } = publicConfig();
  if (!url || !key) return { error: 'Sign-in is not configured yet.' };
  try {
    // The SDK constructs an authorize URL without checking provider availability.
    // Check Supabase's public settings first so disabled providers fail in our UI.
    const response = await fetch(new URL('/auth/v1/settings', url), {
      headers: { apikey: key },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) throw new Error('Auth settings unavailable');
    const settings = z
      .object({ external: z.record(z.string(), z.boolean()) })
      .parse(await response.json());
    if (!settings.external[provider])
      return {
        error: `${providerNames[provider]} sign-in is not available yet. Try another option or use email and password.`,
      };
    const { data, error } = await db.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: oauthCallbackUrl(next),
        skipBrowserRedirect: true,
        ...(provider === 'facebook' ? { scopes: 'email' } : {}),
      },
    });
    if (error || !data.url) throw new Error('Could not start OAuth');
    return { url: data.url };
  } catch {
    return { error: 'Could not connect to sign-in. Please try again shortly.' };
  }
}
