import type { DocumentContent, DocumentEntry, EntrySection } from '../../model/document-content.ts';
import type { EntryId, SectionId } from '../../model/ids.ts';
import { EntryNotFoundError, InvalidEditError } from '../errors.ts';
import { getEntrySection, replaceSection } from './sections.ts';

/** Where an entry lives in a document. */
export interface EntryLocation {
  readonly sectionId: SectionId;
  readonly entryId: EntryId;
}

/** Finds an entry and its position in the section, or throws EntryNotFoundError. */
export function locateEntry(
  section: EntrySection,
  entryId: EntryId,
): { entry: DocumentEntry; index: number } {
  const entries: readonly DocumentEntry[] = section.entries;
  const index = entries.findIndex((entry) => entry.id === entryId);
  const entry = entries[index];
  if (entry === undefined) {
    throw new EntryNotFoundError(entryId);
  }
  return { entry, index };
}

export function getEntry(content: DocumentContent, location: EntryLocation): DocumentEntry {
  return locateEntry(getEntrySection(content, location.sectionId), location.entryId).entry;
}

export interface EntryInsertion {
  readonly sectionId: SectionId;
  readonly entry: DocumentEntry;
  /** Position in the section, from 0 to the current number of entries. */
  readonly index: number;
}

/** Inserts an entry; it must match the section's kind, or the edit is rejected. */
export function insertEntry(
  content: DocumentContent,
  { sectionId, entry, index }: EntryInsertion,
): DocumentContent {
  const section = getEntrySection(content, sectionId);
  if (!Number.isInteger(index) || index < 0 || index > section.entries.length) {
    throw new InvalidEditError(`Cannot insert an entry at position ${String(index)}`);
  }
  const entries: readonly DocumentEntry[] = section.entries;
  return replaceSection(content, sectionId, {
    ...section,
    entries: entries.toSpliced(index, 0, entry),
  });
}

export function removeEntry(content: DocumentContent, location: EntryLocation): DocumentContent {
  const section = getEntrySection(content, location.sectionId);
  const entries: readonly DocumentEntry[] = section.entries;
  return replaceSection(content, location.sectionId, {
    ...section,
    entries: entries.toSpliced(locateEntry(section, location.entryId).index, 1),
  });
}

/** An edited entry that has not been validated yet. */
export interface EntryCandidate {
  readonly id: EntryId;
  readonly [field: string]: unknown;
}

/** Replaces the entry at the location. The candidate is validated with its section. */
export function replaceEntry(
  content: DocumentContent,
  location: EntryLocation,
  candidate: EntryCandidate,
): DocumentContent {
  if (candidate.id !== location.entryId) {
    throw new InvalidEditError('An entry edit cannot change the entry id');
  }
  const section = getEntrySection(content, location.sectionId);
  const entries: readonly unknown[] = section.entries;
  return replaceSection(content, location.sectionId, {
    ...section,
    entries: entries.with(locateEntry(section, location.entryId).index, candidate),
  });
}
