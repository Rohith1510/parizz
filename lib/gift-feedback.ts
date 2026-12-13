export const giftReactions = [
  { value: 'emoji:love', emoji: '🥰', label: 'Loved it' },
  { value: 'emoji:surprise', emoji: '😮', label: 'Surprised' },
  { value: 'emoji:laugh', emoji: '😂', label: 'Made them laugh' },
  { value: 'emoji:touched', emoji: '🥹', label: 'Touched' },
  { value: 'emoji:like', emoji: '🙂', label: 'Liked it' },
] as const;

export const noCommercialRelationship = 'No commercial relationship';

export const disclosureOptions = [
  { value: 'none', label: noCommercialRelationship, text: noCommercialRelationship },
  {
    value: 'affiliate',
    label: 'Affiliate commission',
    text: 'I may earn a commission if you buy this gift.',
  },
  { value: 'sponsored', label: 'Paid promotion', text: 'I was paid to share this find.' },
  {
    value: 'gifted',
    label: 'Received for free',
    text: 'I received this item for free from the seller or maker.',
  },
  { value: 'other', label: 'Other or multiple relationships', text: '' },
] as const;

export function hasCommercialRelationship(disclosure: string | null) {
  return Boolean(disclosure && disclosure !== noCommercialRelationship);
}
