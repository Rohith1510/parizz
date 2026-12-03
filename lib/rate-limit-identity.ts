import 'server-only';
import { headers, cookies } from 'next/headers';
import { createHmac, timingSafeEqual } from 'node:crypto';
export const RATE_COOKIE = 'parizz_rate_limit';
export function sign(value: string) {
  // Accept the previous deployment variable during the rename rollout.
  const key = process.env.PARIZZ_COOKIE_SECRET || process.env.PARIS_COOKIE_SECRET;
  if (!key || key.length < 32) return null;
  return value + '.' + createHmac('sha256', key).update(value).digest('base64url');
}
export function unsign(token: string | undefined) {
  if (!token || token.length > 4096) return null;
  const split = token.lastIndexOf('.');
  if (split < 1) return null;
  const value = token.slice(0, split);
  const expected = sign(value);
  if (!expected) return null;
  const expectedBytes = Buffer.from(expected),
    actualBytes = Buffer.from(token);
  if (expectedBytes.length !== actualBytes.length) return null;
  return timingSafeEqual(expectedBytes, actualBytes) ? value : null;
}
export function rateIdentityFrom(token: string | undefined) {
  const value = unsign(token);
  return value && /^[0-9a-f-]{36}$/.test(value) ? value : null;
}

export async function requestRateIdentity() {
  const h = await headers();
  const forwarded = h.get('x-parizz-rate-limit');
  if (forwarded && /^[0-9a-f-]{36}$/.test(forwarded)) return forwarded;
  return rateIdentityFrom((await cookies()).get(RATE_COOKIE)?.value);
}
