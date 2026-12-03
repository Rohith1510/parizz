import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { randomUUID } from 'node:crypto';
import { sign, rateIdentityFrom, RATE_COOKIE } from '@/lib/rate-limit-identity';
export async function proxy(request: NextRequest) {
  const h = new Headers(request.headers);
  h.delete('x-parizz-rate-limit');
  h.delete('x-parizz-visitor');
  let token = request.cookies.get(RATE_COOKIE)?.value;
  let identity = rateIdentityFrom(token);
  if (!identity) {
    identity = randomUUID();
    token = sign(identity) || undefined;
  }
  if (token) h.set('x-parizz-rate-limit', identity);
  let response = NextResponse.next({ request: { headers: h } });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (url && key) {
    const db = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) {
          values.forEach(({ name, value }) => request.cookies.set(name, value));
          h.set('cookie', request.cookies.toString());
          response = NextResponse.next({ request: { headers: h } });
          values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    await db.auth.getClaims();
  }
  if (token)
    response.cookies.set(RATE_COOKIE, token, {
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
    });
  if (request.cookies.has('parizz_visitor')) response.cookies.delete('parizz_visitor');
  if (request.cookies.has('paris_visitor')) response.cookies.delete('paris_visitor');
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  return response;
}
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|fonts/|photos/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
