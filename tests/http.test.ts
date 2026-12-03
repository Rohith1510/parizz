import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { boundedBody, readJson, AppError } from '../lib/http';
import { createServerClient } from '@supabase/ssr';
import type { CookieOptions } from '@supabase/ssr';
import type { Database } from '../lib/database.types';
import { createSocialSignIn, oauthCallbackUrl } from '../lib/social-auth';
const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.SUPABASE_SECRET_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  delete process.env.NEXT_PUBLIC_APP_URL;
});

function socialClient() {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'public-test-key';
  process.env.NEXT_PUBLIC_APP_URL = 'https://parizz.test';
  const jar = new Map<string, { name: string; value: string; options?: CookieOptions }>();
  const db = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => [...jar.values()],
        setAll: (values) => values.forEach((cookie) => jar.set(cookie.name, cookie)),
      },
    },
  );
  return { db, jar };
}

test('social sign-in creates PKCE cookies and preserves destinations for all three providers', async () => {
  globalThis.fetch = async (input, options) => {
    assert.equal(String(input), 'https://project.supabase.co/auth/v1/settings');
    assert.equal(new Headers(options?.headers).get('apikey'), 'public-test-key');
    assert.equal(options?.cache, 'no-store');
    assert.equal(options?.redirect, 'error');
    assert.ok(options?.signal);
    return Response.json({ external: { google: true, facebook: true, apple: true } });
  };
  for (const provider of ['google', 'facebook', 'apple']) {
    const { db, jar } = socialClient();
    const result = await createSocialSignIn(db, { provider, next: '/gifts/example?save=1' });
    assert.ok('url' in result);
    const authorize = new URL(result.url);
    assert.equal(authorize.origin, 'https://project.supabase.co');
    assert.equal(authorize.pathname, '/auth/v1/authorize');
    assert.equal(authorize.searchParams.get('provider'), provider);
    assert.equal(authorize.searchParams.get('code_challenge_method'), 's256');
    assert.ok(authorize.searchParams.get('code_challenge'));
    const callback = new URL(authorize.searchParams.get('redirect_to')!);
    assert.equal(callback.origin, 'https://parizz.test');
    assert.equal(callback.pathname, '/auth/confirm');
    assert.equal(callback.searchParams.get('flow'), 'oauth');
    assert.equal(callback.searchParams.get('next'), '/gifts/example?save=1');
    assert.ok(
      [...jar.values()].some((cookie) => cookie.name.includes('code-verifier') && cookie.value),
    );
    if (provider === 'facebook') assert.equal(authorize.searchParams.get('scopes'), 'email');
  }
  assert.equal(new URL(oauthCallbackUrl('//evil.test')).searchParams.get('next'), '/');
  assert.equal(new URL(oauthCallbackUrl('/auth/confirm')).searchParams.get('next'), '/');
});

test('disabled and invalid social providers cannot start authorization', async () => {
  const { db, jar } = socialClient();
  let requests = 0;
  globalThis.fetch = async () => {
    requests++;
    return Response.json({ external: { google: false, facebook: false, apple: false } });
  };
  assert.match(
    JSON.stringify(await createSocialSignIn(db, { provider: 'google', next: '/' })),
    /not available yet/,
  );
  assert.equal(requests, 1);
  assert.equal(jar.size, 0);
  assert.ok('error' in (await createSocialSignIn(db, { provider: 'untrusted', next: '/' })));
  assert.equal(requests, 1);
});

test('unavailable or malformed auth settings return a retryable error without PKCE cookies', async () => {
  const { db, jar } = socialClient();
  for (const response of [
    new Response('unavailable', { status: 503 }),
    Response.json({ external: { google: 'true' } }),
  ]) {
    globalThis.fetch = async () => response;
    assert.match(
      JSON.stringify(await createSocialSignIn(db, { provider: 'google', next: '/' })),
      /try again shortly/,
    );
  }
  globalThis.fetch = async () => {
    throw new DOMException('Timed out', 'TimeoutError');
  };
  assert.ok('error' in (await createSocialSignIn(db, { provider: 'apple', next: '/' })));
  assert.equal(jar.size, 0);
});

test('request body limits hold even without Content-Length', async () => {
  const request = new Request('https://parizz.test', { method: 'POST', body: 'x'.repeat(5000) });
  assert.equal(request.headers.has('content-length'), false);
  await assert.rejects(
    boundedBody(request, 4096),
    (e) => e instanceof AppError && e.status === 413,
  );
  await assert.rejects(
    readJson(new Request('https://parizz.test', { method: 'POST', body: 'broken JSON' })),
    (e) => e instanceof AppError && e.status === 400,
  );
});
