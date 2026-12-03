import 'server-only';
import { headers } from 'next/headers';
import { appUrl } from '@/lib/env';
import { adminClient } from '@/lib/supabase/admin';
export class AppError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export async function sameOrigin() {
  const h = await headers();
  if (h.get('origin') !== new URL(appUrl()).origin)
    throw new AppError('Request origin was not accepted.', 403);
}
export async function limit(key: string, count: number, seconds: number) {
  const db = adminClient();
  if (!db) throw new AppError('This feature is waiting for service configuration.', 503);
  const { data, error } = await db.rpc('consume_rate_limit', {
    p_key: key,
    p_limit: count,
    p_seconds: seconds,
  });
  if (error) throw new AppError('Please try again shortly.', 503);
  if (!data) throw new AppError('A little too fast. Please try again later.', 429);
}
export function apiError(error: unknown) {
  if (error instanceof AppError)
    return Response.json({ error: error.message }, { status: error.status });
  return Response.json(
    { error: 'We couldn’t complete that. Your input is safe; please try again.' },
    { status: 500 },
  );
}
export async function boundedBody(request: Request, maxBytes: number) {
  if (Number(request.headers.get('content-length')) > maxBytes)
    throw new AppError('This request is too large.', 413);
  if (!request.body) throw new AppError('A request body is required.');
  const reader = request.body.getReader();
  const parts: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > maxBytes) {
      await reader.cancel();
      throw new AppError('This request is too large.', 413);
    }
    parts.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  return bytes;
}
export async function readJson(request: Request, maxBytes = 4096): Promise<unknown> {
  try {
    return JSON.parse(new TextDecoder().decode(await boundedBody(request, maxBytes)));
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Send a valid JSON request.');
  }
}
export async function readMultipart(request: Request, maxBytes: number) {
  const bytes = await boundedBody(request, maxBytes);
  try {
    return await new Response(bytes, {
      headers: { 'Content-Type': request.headers.get('content-type') || '' },
    }).formData();
  } catch {
    throw new AppError('Send a valid photo or audio form.');
  }
}
