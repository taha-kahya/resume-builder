import type { DocumentContent } from '../../model/document-content.ts';
import { assertNever } from '../../shared/assert-never.ts';
import { InvalidEditError } from '../errors.ts';
import { getEntry, replaceEntry, type EntryLocation } from './entries.ts';

/*
 * Provenance: which profile version a copied part of the document came from.
 * See docs/architecture/data-model.md#profile-sync.
 */

/** A part of the document that can be copied from the profile: the personal details or an entry. */
export type SourcedPart =
  { readonly scope: 'personal' } | ({ readonly scope: 'entry' } & EntryLocation);

/** The profile version the part was copied from, or null if it wasn't copied. */
export function sourceVersion(content: DocumentContent, part: SourcedPart): number | null {
  switch (part.scope) {
    case 'personal':
      return content.personal.source?.version ?? null;
    case 'entry':
      return getEntry(content, part).source?.version ?? null;
    default:
      return assertNever(part);
  }
}

/** Records that the part now matches the given profile version. It must have been copied. */
export function setSourceVersion(
  content: DocumentContent,
  part: SourcedPart,
  version: number,
): DocumentContent {
  if (sourceVersion(content, part) === null) {
    throw new InvalidEditError('Only a part copied from the profile has a source version');
  }
  switch (part.scope) {
    case 'personal':
      return { ...content, personal: { ...content.personal, source: { version } } };
    case 'entry': {
      const entry = getEntry(content, part);
      return replaceEntry(content, part, {
        ...entry,
        source: entry.source && { ...entry.source, version },
      });
    }
    default:
      return assertNever(part);
  }
}
