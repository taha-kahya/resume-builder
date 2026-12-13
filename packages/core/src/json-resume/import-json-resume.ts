import type { z } from 'zod';

import { personalInfoSchema, type PersonalInfo } from '../model/personal.ts';
import {
  newProfileEntrySchema,
  type NewProfileEntry,
  type Profile,
  type ProfileEntryKind,
} from '../model/profile.ts';
import {
  BASICS_FIELD_NAMES,
  IMPORTED_BASICS_FIELDS,
  personalFromJsonResume,
} from './basics-mapping.ts';
import { jsonResumeSchema, type JsonResume } from './json-resume-schema.ts';
import {
  EDUCATION,
  PERIOD_FIELDS,
  PROJECTS,
  SKILLS,
  WORK,
  type SectionMapping,
} from './section-mappings.ts';
import { isEmptyValue } from './without-empty.ts';

/** What a JSON Resume file adds to a profile. */
export interface JsonResumeImport {
  /** The file's personal details. They only fill in empty fields (see fillPersonalInfo). */
  personal: PersonalInfo;
  /** New entries, in file order within each kind. */
  entries: NewProfileEntry[];
  /** Parts of the file a profile has no place for, e.g. "awards" or "work[].summary". */
  skipped: string[];
}

/** Response of POST /profile/json-resume: the updated profile and what was left out. */
export interface ProfileImportResult {
  profile: Profile;
  skipped: string[];
}

/** Something wrong in the file, e.g. { path: "work[1].startDate", message: "must be a YYYY-MM date" }. */
export interface ImportProblem {
  path: string;
  message: string;
}

export type JsonResumeParseResult =
  { success: true; data: JsonResumeImport } | { success: false; problems: ImportProblem[] };

/** Top-level keys that are imported, or that describe the file itself. */
const KNOWN_KEYS = new Set([
  '$schema',
  'meta',
  'basics',
  'work',
  'education',
  'projects',
  'skills',
]);

/**
 * Reads a JSON Resume document into a profile import. Either everything is valid
 * and the import is returned, or every problem is, with its path in the file, so
 * nothing is ever imported in part.
 */
export function parseJsonResume(input: unknown): JsonResumeParseResult {
  const parsed = jsonResumeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      problems: parsed.error.issues.map((issue) => problem(issue.path, issue.message)),
    };
  }
  const resume = parsed.data;
  const personal = personalInfoSchema.safeParse(personalFromJsonResume(resume.basics));
  const candidates = [
    ...entryCandidates(WORK, resume.work),
    ...entryCandidates(EDUCATION, resume.education),
    ...entryCandidates(PROJECTS, resume.projects),
    ...entryCandidates(SKILLS, resume.skills),
  ];
  const results = candidates.map((candidate) => ({
    candidate,
    result: newProfileEntrySchema.safeParse({ kind: candidate.kind, data: candidate.data }),
  }));

  const problems = [
    ...(personal.success ? [] : basicsProblems(personal.error)),
    ...results.flatMap(({ candidate, result }) =>
      result.success ? [] : entryProblems(result.error, candidate),
    ),
  ];
  if (!personal.success || problems.length > 0) {
    return { success: false, problems };
  }
  return {
    success: true,
    data: {
      personal: personal.data,
      entries: results.flatMap(({ result }) => (result.success ? [result.data] : [])),
      skipped: skippedParts(resume),
    },
  };
}

interface EntryCandidate {
  kind: ProfileEntryKind;
  data: unknown;
  /** Where the entry is in the file, e.g. "work[1]". */
  path: string;
  fieldNames: Readonly<Record<string, string>>;
}

function entryCandidates<K extends ProfileEntryKind, Item extends object>(
  mapping: SectionMapping<K, Item>,
  items: readonly Item[] = [],
): EntryCandidate[] {
  return items.map((item, index) => ({
    kind: mapping.kind,
    data: mapping.toData(item),
    path: `${mapping.section}[${String(index)}]`,
    fieldNames: mapping.fieldNames,
  }));
}

/** Points each problem of a mapped entry at the field it came from in the file. */
function entryProblems(error: z.ZodError, candidate: EntryCandidate): ImportProblem[] {
  return error.issues.map(({ path, message }) => {
    // Issue paths start with "data", then the profile field.
    const [, field, ...rest] = path;
    if (field === 'period') {
      const [end, ...after] = rest;
      return problem([candidate.path, end === 'end' ? 'endDate' : 'startDate', ...after], message);
    }
    const name = typeof field === 'string' ? (candidate.fieldNames[field] ?? field) : field;
    return problem([candidate.path, ...(name === undefined ? [] : [name]), ...rest], message);
  });
}

const BASICS_NAMES = new Map(Object.entries(BASICS_FIELD_NAMES));

function basicsProblems(error: z.ZodError): ImportProblem[] {
  return error.issues.map(({ path, message }) => {
    const [field = ''] = path;
    // Links come from both basics.url and basics.profiles, so a link's index isn't the file's.
    const name = typeof field === 'string' ? (BASICS_NAMES.get(field) ?? field) : field;
    return problem(['basics', name], message);
  });
}

/** Top-level sections, and fields of imported sections, that the profile has no place for. */
function skippedParts(resume: JsonResume): string[] {
  const sections = Object.entries(resume)
    .filter(([key, value]) => !KNOWN_KEYS.has(key) && !isEmptyValue(value))
    .map(([key]) => key);
  const basicsFields = unusedFields(
    'basics',
    resume.basics ? [resume.basics] : [],
    IMPORTED_BASICS_FIELDS,
  );
  const entryFields = [WORK, EDUCATION, PROJECTS, SKILLS].flatMap((mapping) =>
    unusedFields(`${mapping.section}[]`, resume[mapping.section] ?? [], importedFields(mapping)),
  );
  return [...basicsFields, ...entryFields, ...sections];
}

function importedFields(mapping: { fieldNames: Readonly<Record<string, string>> }): Set<string> {
  return new Set([...Object.values(mapping.fieldNames), ...PERIOD_FIELDS]);
}

/** "work[].summary" for each field that some item fills in but isn't imported. */
function unusedFields(
  prefix: string,
  items: readonly object[],
  imported: ReadonlySet<string>,
): string[] {
  const unused = items.flatMap((item) =>
    Object.entries(item)
      .filter(([key, value]) => !imported.has(key) && !isEmptyValue(value))
      .map(([key]) => key),
  );
  return [...new Set(unused)].map((key) => `${prefix}.${key}`);
}

/** ["work", 1, "highlights", 0] → "work[1].highlights[0]". */
function problem(path: readonly PropertyKey[], message: string): ImportProblem {
  const text = path
    .map((segment) =>
      typeof segment === 'number' ? `[${String(segment)}]` : `.${String(segment)}`,
    )
    .join('')
    .replace(/^\./, '');
  return { path: text || '(file)', message };
}
