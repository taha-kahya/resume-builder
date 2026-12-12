import { z } from 'zod';

import { educationSchema, experienceSchema, projectSchema, skillGroupSchema } from './entries.ts';
import { profileEntryIdSchema } from './ids.ts';
import { personalInfoSchema } from './personal.ts';
import { versionSchema } from './version.ts';

const entryMeta = {
  id: profileEntryIdSchema,
  version: versionSchema,
  /** Order among the entries of the same kind, starting at 0. */
  position: z.number().int().min(0),
};

export const profileEntrySchema = z.discriminatedUnion('kind', [
  z.object({ ...entryMeta, kind: z.literal('EDUCATION'), data: educationSchema }),
  z.object({ ...entryMeta, kind: z.literal('EXPERIENCE'), data: experienceSchema }),
  z.object({ ...entryMeta, kind: z.literal('PROJECT'), data: projectSchema }),
  z.object({ ...entryMeta, kind: z.literal('SKILL_GROUP'), data: skillGroupSchema }),
]);
export type ProfileEntry = z.infer<typeof profileEntrySchema>;
export type ProfileEntryKind = ProfileEntry['kind'];

export const profileSchema = z.object({
  personal: personalInfoSchema,
  personalVersion: versionSchema,
  entries: z.array(profileEntrySchema),
});
export type Profile = z.infer<typeof profileSchema>;
