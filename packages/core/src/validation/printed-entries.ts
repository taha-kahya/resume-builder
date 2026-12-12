import { DEFAULT_SECTION_TITLES } from '../document/create-document-content.ts';
import type { EntryFieldPath } from '../document/operations/fields.ts';
import type {
  DocumentContent,
  DocumentEntry,
  EntrySection,
  Section,
} from '../model/document-content.ts';

/*
 * Helpers shared by the handlers that check entries. Only what is printed is
 * checked: a hidden section can't make the CV wrong.
 */

/** An entry of a visible section, with where it is. */
export interface PrintedEntry {
  readonly section: EntrySection;
  readonly entry: DocumentEntry;
  /** Its position in the section, from 0. */
  readonly index: number;
}

export function visibleSections(content: DocumentContent): Section[] {
  return content.sections.filter((section) => section.visible);
}

export function printedEntries(content: DocumentContent): PrintedEntry[] {
  return visibleSections(content).flatMap((section) =>
    section.kind === 'summary'
      ? []
      : section.entries.map((entry: DocumentEntry, index) => ({ section, entry, index })),
  );
}

/** "Experience", or the kind's default title when the user cleared it. */
export function sectionName(section: Section): string {
  return section.title.trim() || DEFAULT_SECTION_TITLES[section.kind];
}

/** "Experience, entry 2": where an entry is, as the user sees it. */
export function describeEntry({ section, index }: PrintedEntry): string {
  return `${sectionName(section)}, entry ${String(index + 1)}`;
}

export function entryFieldPath({ section, entry }: PrintedEntry, field: string): EntryFieldPath {
  return { scope: 'entry', sectionId: section.id, entryId: entry.id, field };
}
