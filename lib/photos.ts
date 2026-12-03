export function photoUrl(path: string) {
  if (path.startsWith('blob:')) return path;
  if (path.startsWith('/photos/')) return path;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return base
    ? `${base.replace(/\/$/, '')}/storage/v1/object/public/gift-photos/${path.split('/').map(encodeURIComponent).join('/')}`
    : '/photos/studio.webp';
}

export function videoUrl(path: string) {
  if (path.startsWith('blob:')) return path;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return base
    ? `${base.replace(/\/$/, '')}/storage/v1/object/public/gift-videos/${path.split('/').map(encodeURIComponent).join('/')}`
    : '';
}
