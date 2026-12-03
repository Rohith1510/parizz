export const authProviders = ['google', 'facebook', 'apple'] as const;
export type AuthProvider = (typeof authProviders)[number];
export const providerNames: Record<AuthProvider, string> = {
  google: 'Google',
  facebook: 'Facebook',
  apple: 'Apple',
};
