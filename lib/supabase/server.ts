import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { cache } from 'react';
import type { Database } from '@/lib/database.types';
import { hasSessionCookie } from './session-cookie';
import { publicConfig } from '@/lib/env';
import { googleName } from '@/lib/display-name';
export const serverClient = cache(async () => {
  // Supabase initializes auth and checks token expiry using the current clock.
  // Keep SDK construction behind the request boundary, including during prefetch.
  await connection();
  const jar = await cookies();
  const { url, key } = publicConfig();
  if (!url || !key) return null;
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        try {
          values.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          /* Server Components refresh cookies through proxy. */
        }
      },
    },
  });
});
const verifiedClaims = cache(async () => {
  const { url } = publicConfig();
  if (!url || !hasSessionCookie(url, (await cookies()).getAll())) return null;
  const db = await serverClient();
  if (!db) return null;
  const { data, error } = await db.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return data.claims;
});
export const currentUser = cache(async () => {
  const claims = await verifiedClaims();
  return claims ? { id: claims.sub } : null;
});

// Only the profile owner sees this suggestion. Public gift queries read display_name alone.
export const ownProfile = cache(async () => {
  const claims = await verifiedClaims();
  const db = await serverClient();
  if (!claims || !db) return null;
  const { data } = await db
    .from('profiles')
    .select('display_name,name_pending')
    .eq('id', claims.sub)
    .single();
  if (!data) return null;
  const suggested =
    claims.app_metadata?.provider === 'google' ? googleName(claims.user_metadata) : '';
  return { name: data.display_name, suggestion: data.name_pending ? suggested : undefined };
});
