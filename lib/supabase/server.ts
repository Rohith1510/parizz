import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { cache } from 'react';
import type { Database } from '@/lib/database.types';
import { hasSessionCookie } from './session-cookie';
import { publicConfig } from '@/lib/env';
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
export const currentUser = cache(async () => {
  const { url } = publicConfig();
  if (!url || !hasSessionCookie(url, (await cookies()).getAll())) return null;
  const db = await serverClient();
  if (!db) return null;
  const { data, error } = await db.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return { id: data.claims.sub };
});
