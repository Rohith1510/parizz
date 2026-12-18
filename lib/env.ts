import 'server-only';
export function publicConfig() {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}
export function databaseConfigured() {
  const { url, key } = publicConfig();
  return Boolean(url && key);
}
export function privilegedConfigured() {
  return databaseConfigured() && Boolean(process.env.SUPABASE_SECRET_KEY);
}
export function appUrl() {
  return (
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL
      : 'http://localhost:3000')
  ).replace(/\/$/, '');
}
