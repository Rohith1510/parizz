export function hasSessionCookie(supabaseUrl: string, cookies: { name: string }[]) {
  // Same prefix as Supabase Auth, including SSR's chunked session cookies.
  const prefix = 'sb-' + new URL(supabaseUrl).hostname.split('.')[0] + '-auth-token';
  return cookies.some(({ name }) => name === prefix || name.startsWith(prefix + '.'));
}
