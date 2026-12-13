import type { z } from 'zod';

import type {
  PROFILE_ENTRY_DATA_SCHEMAS,
  ProfileEntry,
  ProfileEntryKind,
} from '../model/profile.ts';
import type {
  JsonResumeEducation,
  JsonResumeProject,
  JsonResumeSkill,
  JsonResumeWork,
} from './json-resume-schema.ts';
import { periodFromJsonResume, periodToJsonResume } from './periods.ts';
import { withoutEmpty } from './without-empty.ts';

/** The JSON Resume sections that hold profile entries. */
export type EntrySectionKey = 'work' | 'education' | 'projects' | 'skills';

/** A profile entry's data as mapped from a file, before validation. */
export type EntryDataCandidate<K extends ProfileEntryKind> = z.input<
  (typeof PROFILE_ENTRY_DATA_SCHEMAS)[K]
>;

/** How one kind of profile entry maps to a JSON Resume section, both ways. */
export interface SectionMapping<K extends ProfileEntryKind, Item extends object> {
  readonly section: EntrySectionKey;
  readonly kind: K;
  /**
   * Each profile field's name in JSON Resume, so problems point into the file.
   * A period maps to startDate and endDate.
   */
  readonly fieldNames: Readonly<Record<Exclude<keyof EntryDataCandidate<K>, 'period'>, string>>;
  toData: (item: Item) => EntryDataCandidate<K>;
  /** Takes the whole entry: TypeScript can relate an entry to its kind, but not its data. */
  fromEntry: (entry: Extract<ProfileEntry, { kind: K }>) => Item;
}

/** Fields read from every section that has dates. */
export const PERIOD_FIELDS = ['startDate', 'endDate'] as const;

export const WORK: SectionMapping<'EXPERIENCE', JsonResumeWork> = {
  section: 'work',
  kind: 'EXPERIENCE',
  fieldNames: {
    company: 'name',
    position: 'position',
    location: 'location',
    highlights: 'highlights',
  },
  toData: (work) => ({
    company: work.name ?? '',
    position: work.position ?? '',
    location: work.location ?? '',
    period: periodFromJsonResume(work),
    highlights: work.highlights ?? [],
  }),
  fromEntry: ({ data }) =>
    withoutEmpty({
      name: data.company,
      position: data.position,
      location: data.location,
      ...periodToJsonResume(data.period),
      highlights: data.highlights,
    }),
};

export const EDUCATION: SectionMapping<'EDUCATION', JsonResumeEducation> = {
  section: 'education',
  kind: 'EDUCATION',
  fieldNames: {
    institution: 'institution',
    degree: 'studyType',
    field: 'area',
    gpa: 'score',
    highlights: 'courses',
  },
  toData: (education) => ({
    institution: education.institution ?? '',
    degree: education.studyType ?? '',
    field: education.area ?? '',
    period: periodFromJsonResume(education),
    gpa: education.score ?? '',
    highlights: education.courses ?? [],
  }),
  fromEntry: ({ data }) =>
    withoutEmpty({
      institution: data.institution,
      studyType: data.degree,
      area: data.field,
      ...periodToJsonResume(data.period),
      score: data.gpa,
      courses: data.highlights,
    }),
};

/** A project has one role; JSON Resume allows several, which are joined. */
const ROLE_SEPARATOR = ', ';

export const PROJECTS: SectionMapping<'PROJECT', JsonResumeProject> = {
  section: 'projects',
  kind: 'PROJECT',
  fieldNames: {
    name: 'name',
    role: 'roles',
    url: 'url',
    description: 'description',
    highlights: 'highlights',
    technologies: 'keywords',
  },
  toData: (project) => ({
    name: project.name ?? '',
    role: (project.roles ?? []).join(ROLE_SEPARATOR),
    url: project.url ?? '',
    period: periodFromJsonResume(project),
    description: project.description ?? '',
    highlights: project.highlights ?? [],
    technologies: project.keywords ?? [],
  }),
  fromEntry: ({ data }) =>
    withoutEmpty({
      name: data.name,
      roles: data.role ? [data.role] : [],
      url: data.url,
      ...periodToJsonResume(data.period),
      description: data.description,
      highlights: data.highlights,
      keywords: data.technologies,
    }),
};

export const SKILLS: SectionMapping<'SKILL_GROUP', JsonResumeSkill> = {
  section: 'skills',
  kind: 'SKILL_GROUP',
  fieldNames: { name: 'name', skills: 'keywords' },
  toData: (skill) => ({ name: skill.name ?? '', skills: skill.keywords ?? [] }),
  fromEntry: ({ data }) => withoutEmpty({ name: data.name, keywords: data.skills }),
};
