import { z } from 'zod';

import { optionalEmailSchema, optionalUrlSchema, shortTextSchema } from './text.ts';

export const MAX_LINKS = 10;

export const linkSchema = z.object({
  label: shortTextSchema,
  url: optionalUrlSchema,
});
export type Link = z.infer<typeof linkSchema>;

export const personalInfoSchema = z.object({
  fullName: shortTextSchema,
  headline: shortTextSchema,
  email: optionalEmailSchema,
  phone: shortTextSchema,
  location: shortTextSchema,
  links: z.array(linkSchema).max(MAX_LINKS),
});
export type PersonalInfo = z.infer<typeof personalInfoSchema>;

/** Personal details of a new profile: every field empty. */
export function emptyPersonalInfo(): PersonalInfo {
  return { fullName: '', headline: '', email: '', phone: '', location: '', links: [] };
}
