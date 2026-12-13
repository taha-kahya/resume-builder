import {
  fillPersonalInfo,
  parseJsonResume,
  personalInfoSchema,
  type ImportProblem,
  type PersonalInfo,
  type Profile,
  type ProfileEntryKind,
} from '@resume-builder/core';

import { ENTRY_KIND_ORDER } from '../entries/entry-kinds.ts';

/** What importing a file would do to the profile, worked out before anything is sent. */
export type ImportPreview =
  | { status: 'not-json' }
  | { status: 'invalid'; problems: ImportProblem[] }
  | {
      status: 'ready';
      /** The parsed file, to post as it is. */
      file: unknown;
      /** How many entries of each kind are added, in profile order; kinds with none are left out. */
      entryCounts: { kind: ProfileEntryKind; count: number }[];
      /** The personal details that are empty now and get a value; links are counted apart. */
      filledFields: (keyof PersonalInfo)[];
      addedLinks: number;
      skipped: string[];
    };

/** Reads a file's text as JSON Resume and compares it with the profile it would go into. */
export function previewImport(text: string, profile: Profile): ImportPreview {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { status: 'not-json' };
  }
  const parsed = parseJsonResume(file);
  if (!parsed.success) {
    return { status: 'invalid', problems: parsed.problems };
  }
  const { personal, entries, skipped } = parsed.data;
  const filled = fillPersonalInfo(profile.personal, personal);
  if (!personalInfoSchema.safeParse(filled).success) {
    return {
      status: 'invalid',
      problems: [{ path: 'basics.profiles', message: 'would give your profile too many links' }],
    };
  }
  return {
    status: 'ready',
    file,
    entryCounts: ENTRY_KIND_ORDER.map((kind) => ({
      kind,
      count: entries.filter((entry) => entry.kind === kind).length,
    })).filter(({ count }) => count > 0),
    filledFields: personalInfoSchema
      .keyof()
      .options.filter((field) => field !== 'links' && filled[field] !== profile.personal[field]),
    addedLinks: filled.links.length - profile.personal.links.length,
    skipped,
  };
}

/** True when the file would add nothing at all. */
export function isEmptyImport(preview: Extract<ImportPreview, { status: 'ready' }>): boolean {
  return (
    preview.entryCounts.length === 0 &&
    preview.filledFields.length === 0 &&
    preview.addedLinks === 0
  );
}
