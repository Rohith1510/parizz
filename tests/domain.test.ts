import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  giftInput,
  sellerUrl,
  safeNext,
  parseFilters,
  filterUrl,
  formatPrice,
} from '../lib/domain';
import { detectShopLink, isGoogleMapsLink } from '../lib/shop-links';
import {
  giftReactions,
  hasCommercialRelationship,
  noCommercialRelationship,
} from '../lib/gift-feedback';
import { encodeCursor, decodeCursor } from '../lib/domain';
import { sign, unsign, rateIdentityFrom } from '../lib/rate-limit-identity';
import { displayName, googleName } from '../lib/display-name';

test('public names are trimmed and Google suggestions never fall back to an email', () => {
  assert.equal(displayName.parse('  Priya S  '), 'Priya S');
  for (const invalid of [undefined, '   ', 'X', 'x'.repeat(61), 'me@example.com', 'a\nb']) {
    assert.equal(displayName.safeParse(invalid).success, false);
  }
  assert.equal(googleName({ full_name: '  மாலர்  ', name: 'Other' }), 'மாலர்');
  assert.equal(googleName({ full_name: 'me@example.com', name: 'Asha' }), 'Asha');
  assert.equal(googleName({ email: 'me@example.com' }), '');
  assert.equal(googleName(undefined), '');
});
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
  disclosure_choice: 'none',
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
  assert.equal(parsed.source_name, 'Independent source');
  assert.equal(giftInput.parse({ ...valid, price: '' }).price_paise, null);
  assert.equal(giftInput.safeParse({ ...valid, price: '-5' }).success, false);
  assert.equal(giftInput.safeParse({ ...valid, price: '1e8' }).success, false);
  assert.equal(giftInput.safeParse({ ...valid, price: '1000001' }).success, false);
  assert.equal(formatPrice({ price_paise: null, price_context: 'seen' }), 'Price not shared');
});
test('domain matching accepts real marketplace short links, not lookalikes', () => {
  assert.equal(detectShopLink('https://fkrt.it/a')?.name, 'Flipkart');
  assert.equal(detectShopLink('https://www.meesho.com/a')?.name, 'Meesho');
  assert.equal(detectShopLink('https://amazon.in.evil.example/a'), null);
  for (const url of [
    'javascript:alert(1)',
    'ftp://example.com',
    'https://user:password@example.com',
    'http://127.0.0.1/a',
  ]) {
    assert.equal(sellerUrl.safeParse(url).success, false);
    assert.equal(detectShopLink(url), null);
  }
  assert.equal(sellerUrl.safeParse('https://www.instagram.com/a-shop/').success, true);
});
test('shop links suggest readable product titles and Instagram handles without guessing', () => {
  assert.equal(
    detectShopLink('https://www.amazon.in/Ceramic-Coffee-Mug/dp/B012345678/ref=abc')?.title,
    'Ceramic Coffee Mug',
  );
  assert.equal(
    detectShopLink('https://meesho.com/ceramic-mug/p/f63zfb?price=1')?.title,
    'Ceramic mug',
  );
  assert.equal(detectShopLink('https://www.ebay.com/itm/123456789012')?.title, '');
  assert.equal(detectShopLink('https://amzn.in/d/abc')?.title, '');
  assert.equal(detectShopLink('https://flipkart.com/%ZZ/p/itm123')?.title, '');
  assert.equal(
    detectShopLink('https://www.instagram.com/little.clay.studio/?igsh=test')?.profile,
    '@little.clay.studio',
  );
  assert.equal(detectShopLink('https://www.instagram.com/explore/')?.profile, '');
  assert.equal(detectShopLink('https://www.instagram.com/reel/ABC123/')?.profile, '');
});
test('filters use controlled taxonomy and survive shareable URL round trips', () => {
  const filters = parseFilters({
    minPrice: '200',
    budget: '500',
    recipient: 'friend',
    interest: 'coffee',
    page: '2',
    occasion: 'birthday',
    q: 'handmade mug',
  });
  const url = filterUrl(filters);
  assert.equal(filters.interest, 'food-drink');
  assert.deepEqual(
    parseFilters(Object.fromEntries(new URL('https://parizz.test' + url).searchParams)),
    filters,
  );
  assert.equal(parseFilters({ interest: 'UNTRUSTED', page: '-10' }).interest, '');
  assert.equal(parseFilters({ page: '-10' }).page, 1);
});
test('price ranges only accept valid slider stops and preserve old budget links', () => {
  assert.equal(filterUrl(parseFilters({ budget: '500' })), '/discover?budget=500');
  assert.equal(filterUrl(parseFilters({ minPrice: '2500' })), '/discover?minPrice=2500');
  assert.equal(parseFilters({ minPrice: '1500', budget: '1000' }).minPrice, '');
  assert.equal(parseFilters({ minPrice: '0', budget: '200' }).minPrice, '');
  assert.equal(filterUrl(parseFilters({ minPrice: '-5', budget: '1e10' })), '/discover');
});
test('sharing accepts an optional public link and a controlled gift category', () => {
  const gift = { ...valid, interests: ['other'] };
  assert.equal(giftInput.parse({ ...gift, source_url: ' ' }).source_url, null);
  assert.equal(
    giftInput.safeParse({ ...gift, source_url: 'https://littleclay.example/about' }).success,
    true,
  );
  for (const url of [
    'https://maps.app.goo.gl/example',
    'https://www.google.com/maps/place/Little+Clay',
  ]) {
    assert.equal(isGoogleMapsLink(url), true);
    assert.equal(giftInput.parse({ ...gift, source_url: url }).source_url, url);
  }
  assert.equal(isGoogleMapsLink('https://maps.app.goo.gl.example/maps'), false);
  assert.equal(giftInput.safeParse({ ...gift, interests: ['unknown'] }).success, false);
});
test('a short note and a reaction are optional, but disclosure must be explicit', () => {
  assert.equal(giftInput.parse({ ...valid, description: '' }).description, '');
  assert.equal(
    giftInput.parse({ ...valid, description: 'Made locally.' }).description,
    'Made locally.',
  );
  assert.equal(giftInput.safeParse({ ...valid, disclosure_choice: '' }).success, false);
  assert.equal(giftInput.safeParse({ ...valid, disclosure_choice: undefined }).success, false);
  assert.equal(
    giftInput.safeParse({ ...valid, disclosure_choice: 'other', commercial_disclosure: 'a' })
      .success,
    false,
  );
  const none = giftInput.parse(valid).commercial_disclosure;
  assert.equal(none, noCommercialRelationship);
  assert.equal(hasCommercialRelationship(none), false);
  const paid = giftInput.parse({ ...valid, disclosure_choice: 'sponsored' }).commercial_disclosure;
  assert.equal(hasCommercialRelationship(paid), true);
  const reaction = giftReactions[0].value;
  assert.equal(
    giftInput.parse({ ...valid, contribution_type: 'gifted', reaction }).reaction,
    reaction,
  );
  assert.equal(giftInput.parse({ ...valid, reaction }).reaction, null);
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
