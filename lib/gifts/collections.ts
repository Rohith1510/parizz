export const collections = [
  {
    slug: 'secret-santa',
    title: 'Secret Santa gifts',
    filters: { occasion: 'secret-santa' },
    question: 'What works for a Secret Santa exchange?',
    answer:
      'Start with the agreed spending limit and one interest your recipient has mentioned. These finds carry the Secret Santa occasion chosen by their contributors.',
  },
  {
    slug: 'birthday-under-1000',
    title: 'Birthday gifts under ₹1,000',
    filters: { occasion: 'birthday', budget: '1000' },
    question: 'How do I choose a birthday gift within ₹1,000?',
    answer:
      'Look for something that fits a hobby or a daily routine. These birthday finds had a recorded price of ₹1,000 or less. Check the current price and delivery charge with the seller.',
  },
  {
    slug: 'gifts-for-colleagues',
    title: 'Gifts for colleagues',
    filters: { recipient: 'colleague' },
    question: 'How do I find a thoughtful gift for a colleague?',
    answer:
      'A shared interest or a conversation at work is a good starting point. Contributors chose a colleague as the recipient for each find here.',
  },
  {
    slug: 'tech-and-games',
    title: 'Gifts for tech and game lovers',
    filters: { interest: 'tech-games' },
    question: 'What should I check before choosing a tech gift?',
    answer:
      'Check which devices the recipient owns, what they play and whether the gift needs an accessory or subscription. These finds were tagged for technology or games.',
  },
  {
    slug: 'anniversary-gifts',
    title: 'Thoughtful anniversary gifts',
    filters: { occasion: 'anniversary' },
    question: 'What makes a good anniversary gift for a couple?',
    answer:
      'Choose something they can enjoy together or something that reflects a memory they share. These finds were tagged for anniversaries by their contributors.',
  },
] as const;
