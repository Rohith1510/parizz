import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { currentUser, serverClient } from '@/lib/supabase/server';
import { adminClient } from '@/lib/supabase/admin';
import { sameOrigin, limit, AppError, apiError, readMultipart } from '@/lib/http';
export async function POST(request: Request) {
  try {
    await sameOrigin();
    const user = await currentUser(),
      db = await serverClient(),
      admin = adminClient();
    if (!user || !db) throw new AppError('Sign in to upload a photograph.', 401);
    if (!admin) throw new AppError('Uploads are waiting for service configuration.', 503);
    await limit('upload:' + user.id, 20, 3600);
    if (Number(request.headers.get('content-length')) > 8500000)
      throw new AppError('Use a photo smaller than 8 MB.', 413);
    const data = await readMultipart(request, 8500000),
      file = data.get('photo');
    if (!(file instanceof File) || file.size === 0 || file.size > 8 * 1024 * 1024)
      throw new AppError('Choose a photo smaller than 8 MB.');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
      throw new AppError('Use a JPEG, PNG or WebP photograph.');
    let buffer: Buffer;
    try {
      const input = Buffer.from(await file.arrayBuffer());
      const meta = await sharp(input, { limitInputPixels: 25000000, animated: false }).metadata();
      if (!['jpeg', 'png', 'webp'].includes(meta.format || '')) throw new Error();
      const image = sharp(input, { limitInputPixels: 25000000, animated: false })
        .rotate()
        .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true });
      buffer = await image.webp({ quality: 78 }).toBuffer();
      if (buffer.length > 250000) buffer = await image.webp({ quality: 60 }).toBuffer();
      if (buffer.length > 307200)
        buffer = await image
          .resize({ width: 900, height: 900, fit: 'inside' })
          .webp({ quality: 50 })
          .toBuffer();
      if (buffer.length > 307200) throw new Error();
    } catch {
      throw new AppError('That file couldn’t be processed. Try a smaller JPEG or PNG.');
    }
    const path = user.id + '/' + randomUUID() + '.webp';
    const { error: lease } = await admin.from('photo_uploads').insert({ path, user_id: user.id });
    if (lease) throw new AppError('Couldn’t prepare your upload. Please retry.', 503);
    const { error } = await db.storage
      .from('gift-photos')
      .upload(path, buffer, { contentType: 'image/webp', cacheControl: '31536000', upsert: false });
    if (error)
      throw new AppError('Upload failed. Keep this form open and try the photo again.', 503);
    return Response.json({ path, bytes: buffer.length });
  } catch (error) {
    return apiError(error);
  }
}
