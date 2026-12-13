import { z } from 'zod';

/*
 * The parts of the JSON Resume format (https://jsonresume.org/schema) that map to
 * a profile. Every field is optional, as in the format. Objects are loose, so a
 * file with fields or sections we don't use is still accepted.
 */

export const JSON_RESUME_SCHEMA_URL =
  'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json';

const text = z.string().optional();
const texts = z.array(z.string()).optional();

const locationSchema = z.looseObject({
  address: text,
  postalCode: text,
  city: text,
  countryCode: text,
  region: text,
});

const socialProfileSchema = z.looseObject({ network: text, username: text, url: text });

export const jsonResumeBasicsSchema = z.looseObject({
  name: text,
  label: text,
  email: text,
  phone: text,
  url: text,
  summary: text,
  location: locationSchema.optional(),
  profiles: z.array(socialProfileSchema).optional(),
});
export type JsonResumeBasics = z.infer<typeof jsonResumeBasicsSchema>;

/** Dates are ISO 8601: YYYY-MM-DD, YYYY-MM or YYYY. */
const period = { startDate: text, endDate: text };

export const jsonResumeWorkSchema = z.looseObject({
  name: text,
  position: text,
  location: text,
  ...period,
  summary: text,
  highlights: texts,
});
export type JsonResumeWork = z.infer<typeof jsonResumeWorkSchema>;

export const jsonResumeEducationSchema = z.looseObject({
  institution: text,
  area: text,
  studyType: text,
  ...period,
  score: text,
  courses: texts,
});
export type JsonResumeEducation = z.infer<typeof jsonResumeEducationSchema>;

export const jsonResumeProjectSchema = z.looseObject({
  name: text,
  description: text,
  highlights: texts,
  keywords: texts,
  ...period,
  url: text,
  roles: texts,
});
export type JsonResumeProject = z.infer<typeof jsonResumeProjectSchema>;

export const jsonResumeSkillSchema = z.looseObject({ name: text, keywords: texts });
export type JsonResumeSkill = z.infer<typeof jsonResumeSkillSchema>;

export const jsonResumeSchema = z.looseObject({
  basics: jsonResumeBasicsSchema.optional(),
  work: z.array(jsonResumeWorkSchema).optional(),
  education: z.array(jsonResumeEducationSchema).optional(),
  projects: z.array(jsonResumeProjectSchema).optional(),
  skills: z.array(jsonResumeSkillSchema).optional(),
});
export type JsonResume = z.infer<typeof jsonResumeSchema>;
