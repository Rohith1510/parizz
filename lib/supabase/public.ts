import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/database.types';
import { publicConfig } from '@/lib/env';

// Shared cache loaders must never inherit a visitor's JWT or a privileged key.
export function publicCatalogClient() {
  const { url, key } = publicConfig();
  if (!url || !key) return null;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
