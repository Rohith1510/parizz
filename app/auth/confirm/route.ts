import { type EmailOtpType } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { serverClient } from '@/lib/supabase/server';
import { safeNext } from '@/lib/domain';
import { appUrl } from '@/lib/env';
export async function GET(request: Request) {
  const url = new URL(request.url),
    token_hash = url.searchParams.get('token_hash'),
    type = url.searchParams.get('type');
  const oauth = url.searchParams.get('flow') === 'oauth';
  const failed = () => {
    const destination = new URL('/sign-in', appUrl());
    destination.searchParams.set(
      'error',
      oauth
        ? url.searchParams.get('error') === 'access_denied'
          ? 'oauth_cancelled'
          : 'oauth'
        : 'expired',
    );
    destination.searchParams.set('next', safeNext(url.searchParams.get('next')));
    return NextResponse.redirect(destination);
  };
  if (url.searchParams.has('error')) return failed();
  const db = await serverClient();
  const code = url.searchParams.get('code');
  if (db && code) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) {
      const recovery = url.searchParams.get('flow') === 'recovery';
      return NextResponse.redirect(
        new URL(
          recovery
            ? '/sign-in?mode=reset&next=' +
                encodeURIComponent(safeNext(url.searchParams.get('next')))
            : safeNext(url.searchParams.get('next')),
          appUrl(),
        ),
      );
    }
  }
  if (db && token_hash && ['email', 'signup', 'magiclink', 'recovery'].includes(type || '')) {
    const { error } = await db.auth.verifyOtp({ token_hash, type: type as EmailOtpType });
    if (!error)
      return NextResponse.redirect(
        new URL(
          type === 'recovery'
            ? '/sign-in?mode=reset&next=' +
                encodeURIComponent(safeNext(url.searchParams.get('next')))
            : safeNext(url.searchParams.get('next')),
          appUrl(),
        ),
      );
  }
  return failed();
}
