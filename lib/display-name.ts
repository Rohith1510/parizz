import { z } from 'zod';

export const displayName = z
  .string()
  .trim()
  .min(2)
  .max(60)
  .regex(/^[^@\p{Cc}]+$/u);
export const nameError = 'Use a name or nickname of 2–60 characters without an email address.';

// Never turn an email address into a public name.
export function googleName(metadata: Record<string, unknown> | undefined) {
  for (const candidate of [metadata?.full_name, metadata?.name, metadata?.given_name]) {
    const parsed = displayName.safeParse(candidate);
    if (parsed.success) return parsed.data;
  }
  return '';
}
