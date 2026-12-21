export const authProviders = ['google'] as const;
export type AuthProvider = (typeof authProviders)[number];
export const providerNames: Record<AuthProvider, string> = {
  google: 'Google',
};
