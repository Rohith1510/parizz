export const interests = [
  'food-drink',
  'home-living',
  'style-wellness',
  'books-creativity',
  'tech-games',
  'sports-outdoors',
  'experiences',
  'pets',
  'other',
] as const;

export type GiftCategory = (typeof interests)[number];

export const categoryLabels: Record<GiftCategory, string> = {
  'food-drink': 'Food & drink',
  'home-living': 'Home & living',
  'style-wellness': 'Style & wellness',
  'books-creativity': 'Books & creativity',
  'tech-games': 'Tech & games',
  'sports-outdoors': 'Sports & outdoors',
  experiences: 'Experiences',
  pets: 'Pets',
  other: 'Other',
};

export const legacyCategories = {
  art: 'books-creativity',
  books: 'books-creativity',
  coffee: 'food-drink',
  cooking: 'food-drink',
  design: 'home-living',
  games: 'tech-games',
  gardening: 'home-living',
  music: 'books-creativity',
  travel: 'experiences',
  wellness: 'style-wellness',
  tech: 'tech-games',
} as const satisfies Record<string, GiftCategory>;

export function categoryFor(value: string): GiftCategory | undefined {
  if (Object.hasOwn(categoryLabels, value)) return value as GiftCategory;
  if (Object.hasOwn(legacyCategories, value))
    return legacyCategories[value as keyof typeof legacyCategories];
}

export function giftCategories(tags: readonly string[]) {
  return [...new Set(tags.map(categoryFor).filter((category) => category !== undefined))];
}

export function tagsForCategory(category: GiftCategory) {
  return [
    category,
    ...Object.keys(legacyCategories).filter((tag) => categoryFor(tag) === category),
  ];
}
