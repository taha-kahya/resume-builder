import { z } from 'zod';

import { dateRangeSchema } from './dates.ts';
import {
  longTextSchema,
  optionalUrlSchema,
  shortTextSchema,
  tagListSchema,
  textListSchema,
} from './text.ts';

/*
 * The data of each entry kind. Shared by profile entries and document entries:
 * a document entry holds a copy of a profile entry's data.
 */

export const educationSchema = z.object({
  institution: shortTextSchema,
  degree: shortTextSchema,
  field: shortTextSchema,
  period: dateRangeSchema,
  gpa: shortTextSchema,
  highlights: textListSchema,
});
export type Education = z.infer<typeof educationSchema>;

export const experienceSchema = z.object({
  company: shortTextSchema,
  position: shortTextSchema,
  location: shortTextSchema,
  period: dateRangeSchema,
  highlights: textListSchema,
});
export type Experience = z.infer<typeof experienceSchema>;

export const projectSchema = z.object({
  name: shortTextSchema,
  role: shortTextSchema,
  url: optionalUrlSchema,
  period: dateRangeSchema,
  description: longTextSchema,
  highlights: textListSchema,
  technologies: tagListSchema,
});
export type Project = z.infer<typeof projectSchema>;

export const skillGroupSchema = z.object({
  name: shortTextSchema,
  skills: tagListSchema,
});
export type SkillGroup = z.infer<typeof skillGroupSchema>;
