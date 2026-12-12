import { z } from 'zod';

import { educationSchema, experienceSchema, projectSchema, skillGroupSchema } from './entries.ts';
import { profileEntryIdSchema } from './ids.ts';
import { personalInfoSchema } from './personal.ts';
import { versionSchema } from './version.ts';

/** The data schema of each kind of profile entry. Everything below is derived from it. */
export const PROFILE_ENTRY_DATA_SCHEMAS = {
  EDUCATION: educationSchema,
  EXPERIENCE: experienceSchema,
  PROJECT: projectSchema,
  SKILL_GROUP: skillGroupSchema,
} as const;

export type ProfileEntryKind = keyof typeof PROFILE_ENTRY_DATA_SCHEMAS;

/** The data of a profile entry of the given kind. */
export type ProfileEntryData<K extends ProfileEntryKind> = z.infer<
  (typeof PROFILE_ENTRY_DATA_SCHEMAS)[K]
>;

const noPeriod = () => ({ start: null, end: null });

const EMPTY_DATA: { [K in ProfileEntryKind]: () => ProfileEntryData<K> } = {
  EDUCATION: () => ({
    institution: '',
    degree: '',
    field: '',
    period: noPeriod(),
    gpa: '',
    highlights: [],
  }),
  EXPERIENCE: () => ({
    company: '',
    position: '',
    location: '',
    period: noPeriod(),
    highlights: [],
  }),
  PROJECT: () => ({
    name: '',
    role: '',
    url: '',
    period: noPeriod(),
    description: '',
    highlights: [],
    technologies: [],
  }),
  SKILL_GROUP: () => ({ name: '', skills: [] }),
};

/** The data of a new, blank entry of the given kind. */
export function emptyProfileEntryData<K extends ProfileEntryKind>(kind: K): ProfileEntryData<K> {
  return EMPTY_DATA[kind]();
}
export const profileEntryKindSchema = z.enum(
  Object.keys(PROFILE_ENTRY_DATA_SCHEMAS) as [ProfileEntryKind, ...ProfileEntryKind[]],
);

/** One object schema per kind, each extended with `fields`. */
function perKind<Fields extends z.ZodRawShape>(fields: Fields) {
  const { EDUCATION, EXPERIENCE, PROJECT, SKILL_GROUP } = PROFILE_ENTRY_DATA_SCHEMAS;
  return [
    z.object({ ...fields, kind: z.literal('EDUCATION'), data: EDUCATION }),
    z.object({ ...fields, kind: z.literal('EXPERIENCE'), data: EXPERIENCE }),
    z.object({ ...fields, kind: z.literal('PROJECT'), data: PROJECT }),
    z.object({ ...fields, kind: z.literal('SKILL_GROUP'), data: SKILL_GROUP }),
  ] as const;
}

export const profileEntrySchema = z.discriminatedUnion(
  'kind',
  perKind({
    id: profileEntryIdSchema,
    version: versionSchema,
    /** Order among the entries of the same kind, starting at 0. */
    position: z.number().int().min(0),
  }),
);
export type ProfileEntry = z.infer<typeof profileEntrySchema>;

/** Request body for adding an entry: its kind and data. */
export const newProfileEntrySchema = z.discriminatedUnion('kind', perKind({}));
export type NewProfileEntry = z.infer<typeof newProfileEntrySchema>;

/**
 * Validates a partial update of an entry's data. Unknown fields are rejected
 * rather than silently dropped, so a typo in a field name is reported.
 */
export function profileEntryDataPatchSchema(kind: ProfileEntryKind) {
  return z.strictObject(PROFILE_ENTRY_DATA_SCHEMAS[kind].partial().shape);
}

export const profileSchema = z.object({
  personal: personalInfoSchema,
  personalVersion: versionSchema,
  entries: z.array(profileEntrySchema),
});
export type Profile = z.infer<typeof profileSchema>;

/** Personal details with their version, as returned by PUT /profile/personal. */
export type PersonalDetails = Pick<Profile, 'personal' | 'personalVersion'>;

/** Request body of PATCH /profile/entries/:id: the fields to change. */
export interface ProfileEntryPatch {
  data: Record<string, unknown>;
}

/** Request body of PUT /profile/entries/order: every entry id of one kind, in the new order. */
export const profileEntryOrderSchema = z.object({
  kind: profileEntryKindSchema,
  ids: z.array(profileEntryIdSchema),
});
export type ProfileEntryOrder = z.infer<typeof profileEntryOrderSchema>;
