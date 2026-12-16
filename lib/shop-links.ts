const shops = [
  {
    name: 'Amazon',
    icon: 'amazon',
    domains: ['amazon.in', 'amazon.com', 'amazon.co.uk', 'amzn.in', 'amzn.to'],
    productPath: /^\/([^/]+)\/dp\/[a-z0-9]{10}(?:\/ref=[^/]*)?\/?$/i,
  },
  {
    name: 'Flipkart',
    icon: 'flipkart',
    domains: ['flipkart.com', 'fkrt.it'],
    productPath: /^\/([^/]+)\/p\/itm[a-z0-9]+\/?$/i,
  },
  {
    name: 'Meesho',
    icon: 'meesho',
    domains: ['meesho.com', 'meesho.in'],
    productPath: /^\/([^/]+)\/p\/[a-z0-9]+\/?$/i,
  },
  {
    name: 'AJIO',
    icon: 'ajio',
    domains: ['ajio.com'],
    productPath: /^\/([^/]+)\/p\/[\w-]+\/?$/i,
  },
  {
    name: 'eBay',
    icon: 'ebay',
    domains: ['ebay.com', 'ebay.co.uk', 'ebay.in', 'ebay.us'],
    productPath: /^\/itm\/([^/]+)\/\d+\/?$/i,
  },
  { name: 'Instagram', icon: 'instagram', domains: ['instagram.com', 'instagr.am'] },
  {
    name: 'Etsy',
    icon: 'etsy',
    domains: ['etsy.com', 'etsy.me'],
    productPath: /^\/(?:[a-z]{2}\/)?listing\/\d+\/([^/]+)\/?$/i,
  },
  {
    name: 'Myntra',
    icon: 'myntra',
    domains: ['myntra.com'],
    productPath: /^\/[^/]+\/[^/]+\/([^/]+)\/\d+\/buy\/?$/i,
  },
];

function titleFromSlug(slug: string | undefined) {
  if (!slug) return '';
  try {
    const words = decodeURIComponent(slug).replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (words.length < 3 || words.length > 100 || !/^\p{L}[\p{L}\p{M}\p{N} .,'&()+]+$/u.test(words))
      return '';
    return words.replace(/^\p{L}/u, (letter) => letter.toUpperCase());
  } catch {
    return '';
  }
}

const instagramReserved = new Set([
  'about',
  'accounts',
  'api',
  'challenge',
  'developer',
  'direct',
  'directory',
  'emails',
  'explore',
  'legal',
  'p',
  'privacy',
  'reel',
  'reels',
  'share',
  'stories',
  'terms',
  'tv',
  'web',
]);

export function detectShopLink(value: string) {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;

  const host = url.hostname.replace(/\.$/, '');
  const shop = shops.find(({ domains }) =>
    domains.some((domain) => host === domain || host.endsWith(`.${domain}`)),
  );
  if (!shop) return null;

  const handle = shop.icon === 'instagram' && /^\/([\w.]{2,30})\/?$/.exec(url.pathname)?.[1];
  const profile =
    handle && /[a-z]/i.test(handle) && !instagramReserved.has(handle.toLowerCase())
      ? `@${handle}`
      : '';

  return {
    name: shop.name,
    icon: `/shop-icons/${shop.icon}.ico`,
    title: titleFromSlug(shop.productPath?.exec(url.pathname)?.[1]),
    profile,
  };
}

export function shopIconFor(value: string | null) {
  if (!value) return undefined;
  return isGoogleMapsLink(value) ? '/shop-icons/google-maps.png' : detectShopLink(value)?.icon;
}

export function isGoogleMapsLink(value: string | null) {
  if (!value || !URL.canParse(value)) return false;
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return false;
  const host = url.hostname.replace(/^www\./, '');
  return (
    host === 'maps.app.goo.gl' ||
    host === 'maps.google.com' ||
    (host === 'goo.gl' && url.pathname.startsWith('/maps/')) ||
    (['google.com', 'google.co.in'].includes(host) && /^\/maps(?:\/|$)/.test(url.pathname))
  );
}
