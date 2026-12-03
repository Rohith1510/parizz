import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  giftInput,
  sourceFor,
  sellerUrl,
  safeNext,
  parseFilters,
  filterUrl,
  formatPrice,
} from '../lib/domain';
import { encodeCursor, decodeCursor } from '../lib/domain';
import { sign, unsign, rateIdentityFrom } from '../lib/rate-limit-identity';
const id = '00000000-0000-4000-8000-000000000001';
const valid = {
  submission_key: id,
  contribution_type: 'found',
  title: 'A handmade coffee mug',
  description: 'A little irregular, with a comfortable handle and a warm glaze.',
  original_language: 'en',
  price: '499.50',
  price_recorded_at: '2026-01-01',
  source_name: 'Independent source',
  source_url: 'https://amzn.in/a/abc',
  photo_path: id + '/' + id + '.webp',
  recipient: 'colleague',
  occasion: 'secret-santa',
  interests: ['coffee'],
  reaction: 'Not applicable',
  commercial_disclosure: '',
};
test('media input bounds photos and video paths without changing older single-photo inputs', () => {
  assert.deepEqual(giftInput.parse(valid).additional_photo_paths, []);
  assert.equal(giftInput.parse(valid).video_path, null);
  const extras = Array.from({ length: 4 }, () => id + '/' + crypto.randomUUID() + '.webp');
  assert.equal(
    giftInput.parse({
      ...valid,
      additional_photo_paths: extras,
      video_path: id + '/' + id + '.mp4',
    }).additional_photo_paths.length,
    4,
  );
  assert.equal(
    giftInput.safeParse({ ...valid, additional_photo_paths: [valid.photo_path] }).success,
    false,
  );
  assert.equal(
    giftInput.safeParse({
      ...valid,
      additional_photo_paths: [...extras, id + '/' + crypto.randomUUID() + '.webp'],
    }).success,
    false,
  );
  assert.equal(
    giftInput.safeParse({ ...valid, video_path: 'https://example.com/clip.mp4' }).success,
    false,
  );
});
test('money uses exact integer paise, missing price stays unknown, context follows contribution', () => {
  const parsed = giftInput.parse(valid);
  assert.equal(parsed.price_paise, 49950);
  assert.equal(parsed.price_context, 'seen');
  assert.equal(parsed.reaction, null);
  assert.equal(parsed.source_name, 'Amazon');
  assert.equal(giftInput.parse({ ...valid, price: '' }).price_paise, null);
  assert.equal(giftInput.safeParse({ ...valid, price: '-5' }).success, false);
  assert.equal(giftInput.safeParse({ ...valid, price: '1e8' }).success, false);
  assert.equal(giftInput.safeParse({ ...valid, price: '1000001' }).success, false);
  assert.equal(formatPrice({ price_paise: null, price_context: 'seen' }), 'Price not shared');
});
test('domain matching accepts real marketplace short links, not lookalikes', () => {
  assert.equal(sourceFor('https://fkrt.it/a', 'Other'), 'Flipkart');
  assert.equal(sourceFor('https://www.meesho.com/a', 'Other'), 'Meesho');
  assert.equal(sourceFor('https://amazon.in.evil.example/a', 'Other'), 'Other');
  for (const url of [
    'javascript:alert(1)',
    'ftp://example.com',
    'https://user:password@example.com',
    'http://127.0.0.1/a',
  ])
    assert.equal(sellerUrl.safeParse(url).success, false);
  assert.equal(sellerUrl.safeParse('https://www.instagram.com/a-shop/').success, true);
});
test('filters use controlled taxonomy and survive shareable URL round trips', () => {
  const filters = parseFilters({
    budget: '500',
    recipient: 'friend',
    interest: 'coffee',
    page: '2',
    occasion: 'birthday',
    q: 'handmade mug',
  });
  const url = filterUrl(filters);
  assert.deepEqual(
    parseFilters(Object.fromEntries(new URL('https://parizz.test' + url).searchParams)),
    filters,
  );
  assert.equal(parseFilters({ interest: 'UNTRUSTED', page: '-10' }).interest, '');
  assert.equal(parseFilters({ page: '-10' }).page, 1);
});
test('discovery cursors preserve timestamp precision and reject filter injection', () => {
  const cursor = encodeCursor({
    curated_rank: 1000,
    created_at: '2026-11-24T10:00:00.123456+00:00',
    id,
  });
  assert.deepEqual(decodeCursor(cursor), { r: 1000, t: '2026-11-24T10:00:00.123456+00:00', i: id });
  assert.equal(
    decodeCursor(
      btoa(JSON.stringify({ r: '0),moderation_status.eq.hidden', t: 'anything', i: id })),
    ),
    null,
  );
  assert.equal(parseFilters({ cursor: 'untrusted;' }).cursor, '');
});
test('auth destinations stay local and reject protocol-relative and backslash redirects', () => {
  for (const input of [
    'https://evil.test',
    '//evil.test',
    '/\\evil.test',
    '/auth/confirm',
    '/sign-in',
    '/\t/evil.test',
    '/\nLocation: evil',
  ])
    assert.equal(safeNext(input), '/');
  assert.equal(safeNext('/gifts/' + id + '#report'), '/gifts/' + id + '#report');
});
test('abuse-protection cookie rejects tampering', () => {
  process.env.PARIZZ_COOKIE_SECRET = 'a'.repeat(64);
  const token = sign(id)!;
  assert.equal(rateIdentityFrom(token), id);
  assert.equal(unsign(token + 'x'), null);
  assert.equal(unsign(token.slice(0, -1) + 'अ'), null);
  assert.equal(unsign(token.replace(id, '11111111-1111-4111-8111-111111111111')), null);
  delete process.env.PARIZZ_COOKIE_SECRET;
  assert.equal(sign(id), null);
});
