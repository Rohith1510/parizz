import { z } from 'zod';
import { disclosureOptions, noCommercialRelationship } from './gift-feedback';
import { categoryFor, categoryLabels, interests, legacyCategories } from './gift-categories';

export { interests } from './gift-categories';
export const recipients = ['friend', 'colleague', 'partner', 'sibling', 'parent', 'child'] as const;
export const occasions = [
  'secret-santa',
  'birthday',
  'just-because',
  'housewarming',
  'anniversary',
] as const;
export const languages = ['en', 'hi', 'ta'] as const;
export type Language = (typeof languages)[number];
export const languageNames = { en: 'English', hi: 'हिन्दी', ta: 'தமிழ்' };
export const contributionLabels = {
  gifted: 'I gifted this',
  found: 'I found this',
  made: 'I made this',
};
export function todayInIndia() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}
export function label(value: string) {
  if (Object.hasOwn(categoryLabels, value))
    return categoryLabels[value as keyof typeof categoryLabels];
  return value.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase());
}
export function safeNext(value: unknown): string {
  return typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !/[\\\u0000-\u0020\u007f]/.test(value) &&
    !/^\/(?:auth\/|sign-in(?:[/?#]|$))/.test(value)
    ? value
    : '/';
}
export const sellerUrl = z
  .string()
  .trim()
  .max(2048)
  .url()
  .refine((value) => {
    try {
      const u = new URL(value);
      return (
        ['https:', 'http:'].includes(u.protocol) &&
        !u.username &&
        !u.password &&
        u.hostname.includes('.') &&
        !/^(localhost|127\.|0\.|169\.254\.|10\.|192\.168\.)/.test(u.hostname)
      );
    } catch {
      return false;
    }
  }, 'Use a public website or location link starting with https:// or http://.');
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);
export const giftInput = z
  .object({
    submission_key: z.uuid(),
    contribution_type: z.enum(['gifted', 'found', 'made']),
    title: z.string().trim().min(3).max(100),
    description: z.string().trim().max(1500).default(''),
    original_language: z.enum(languages),
    price: z
      .string()
      .trim()
      .regex(/^(?:\d{1,7}(?:\.\d{1,2})?)?$/, 'Use a price with up to two decimal places.')
      .transform((v) => (v === '' ? null : Math.round(Number(v) * 100)))
      .refine((v) => v === null || v <= 100000000, 'Maximum price is ₹10,00,000.'),
    price_recorded_at: z.iso
      .date()
      .refine((v) => v <= todayInIndia(), 'Choose today or an earlier date.'),
    source_name: z.string().trim().min(2).max(80),
    source_url: z
      .string()
      .trim()
      .pipe(z.union([z.literal(''), sellerUrl]))
      .default('')
      .transform((v) => v || null),
    photo_path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/),
    additional_photo_paths: z
      .array(z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/))
      .max(4)
      .default([]),
    video_path: z
      .union([z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.mp4$/), z.literal('')])
      .optional()
      .transform((v) => v || null),
    recipient: z.union([z.enum(recipients), z.literal('')]).transform((v) => v || null),
    occasion: z.union([z.enum(occasions), z.literal('')]).transform((v) => v || null),
    interests: z
      .array(
        z
          .string()
          .refine(
            (tag) => Object.hasOwn(categoryLabels, tag) || Object.hasOwn(legacyCategories, tag),
            'Choose a gift category.',
          ),
      )
      .min(1)
      .max(5)
      .transform((v) => [...new Set(v)]),
    reaction: optionalText(500),
    disclosure_choice: z.enum(
      disclosureOptions.map(({ value }) => value),
      'Choose a commercial disclosure.',
    ),
    commercial_disclosure: z.string().trim().max(300).default(''),
  })
  .superRefine((v, ctx) => {
    const paths = [v.photo_path, ...v.additional_photo_paths];
    if (new Set(paths).size !== paths.length)
      ctx.addIssue({
        code: 'custom',
        path: ['additional_photo_paths'],
        message: 'Choose different photos for each position.',
      });
    if (v.disclosure_choice === 'other' && v.commercial_disclosure.length < 3)
      ctx.addIssue({
        code: 'custom',
        path: ['commercial_disclosure'],
        message: 'Describe the relationship in at least 3 characters.',
      });
    if (
      v.disclosure_choice === 'other' &&
      v.commercial_disclosure.toLowerCase() === noCommercialRelationship.toLowerCase()
    )
      ctx.addIssue({
        code: 'custom',
        path: ['disclosure_choice'],
        message: 'Choose No commercial relationship if it applies.',
      });
  })
  .transform(({ price, disclosure_choice, commercial_disclosure, ...v }) => ({
    ...v,
    price_paise: price,
    commercial_disclosure:
      disclosure_choice === 'other'
        ? commercial_disclosure
        : disclosureOptions.find(({ value }) => value === disclosure_choice)!.text,
    reaction: v.contribution_type === 'gifted' ? v.reaction : null,
    price_context: ({ gifted: 'paid', found: 'seen', made: 'maker' } as const)[v.contribution_type],
  }));

const cursorSchema = z
  .object({
    r: z.number().int().min(-2147483648).max(2147483647),
    t: z.iso.datetime({ offset: true }),
    i: z.uuid(),
  })
  .strict();
export function decodeCursor(value: string) {
  try {
    return cursorSchema.parse(JSON.parse(atob(value.replaceAll('-', '+').replaceAll('_', '/'))));
  } catch {
    return null;
  }
}
export function encodeCursor(gift: { curated_rank: number; created_at: string; id: string }) {
  return btoa(JSON.stringify({ r: gift.curated_rank, t: gift.created_at, i: gift.id }))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}
// Finer steps for everyday gifts, with an open upper end for larger purchases.
export const priceSteps = [
  ...Array.from({ length: 21 }, (_, i) => i * 100),
  ...Array.from({ length: 12 }, (_, i) => 2250 + i * 250),
  6000,
  7000,
  8000,
  9000,
  10000,
  15000,
  20000,
  25000,
  50000,
  100000,
];
const priceBound = z.enum(priceSteps.slice(1).map(String)).catch('');
export const filtersSchema = z.object({
  q: z.string().trim().max(100).catch(''),
  minPrice: priceBound,
  budget: priceBound,
  recipient: z.union([z.enum(recipients), z.literal('')]).catch(''),
  interest: z.preprocess(
    (value) => (typeof value === 'string' ? (categoryFor(value) ?? '') : ''),
    z.enum([...interests, '']),
  ),
  occasion: z.union([z.enum(occasions), z.literal('')]).catch(''),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
  cursor: z
    .string()
    .max(400)
    .regex(/^[A-Za-z0-9_-]*$/)
    .refine((v) => !v || Boolean(decodeCursor(v)))
    .catch(''),
  direction: z.enum(['next', 'previous']).catch('next'),
});
export type Filters = z.infer<typeof filtersSchema>;
export function parseFilters(input: Record<string, string | string[] | undefined>): Filters {
  const filters = filtersSchema.parse(input);
  if (filters.budget && Number(filters.minPrice) >= Number(filters.budget)) filters.minPrice = '';
  return filters;
}
export function filterUrl(filters: Partial<Filters>, base = '/discover') {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters))
    if (value && !(key === 'page' && value === 1) && !(key === 'direction' && !filters.cursor))
      params.set(key, String(value));
  return base + (params.size ? '?' + params : '');
}
export function formatPrice(gift: { price_paise: number | null; price_context: string }) {
  if (gift.price_paise === null) return 'Price not shared';
  const price = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: gift.price_paise % 100 ? 2 : 0,
  }).format(gift.price_paise / 100);
  return gift.price_context === 'maker'
    ? `${price} stated by maker`
    : `${price} ${gift.price_context}`;
}
export function dateLabel(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value));
}
