import {
  sectionSchema,
  type DocumentContent,
  type EntrySection,
  type Section,
} from '../../model/document-content.ts';
import type { SectionId } from '../../model/ids.ts';
import { InvalidEditError, SectionNotFoundError } from '../errors.ts';

/** Finds a section and its position, or throws SectionNotFoundError. */
export function locateSection(
  content: DocumentContent,
  sectionId: SectionId,
): { section: Section; index: number } {
  const index = content.sections.findIndex((section) => section.id === sectionId);
  const section = content.sections[index];
  if (section === undefined) {
    throw new SectionNotFoundError(sectionId);
  }
  return { section, index };
}

export function getSection(content: DocumentContent, sectionId: SectionId): Section {
  return locateSection(content, sectionId).section;
}

export function getEntrySection(content: DocumentContent, sectionId: SectionId): EntrySection {
  const section = getSection(content, sectionId);
  if (section.kind === 'summary') {
    throw new InvalidEditError(`Section "${sectionId}" has no entries`);
  }
  return section;
}

/**
 * Replaces the section with the same id. Every section edit goes through here:
 * the candidate is validated, so an edit can never produce an invalid section.
 */
export function replaceSection(
  content: DocumentContent,
  sectionId: SectionId,
  candidate: unknown,
): DocumentContent {
  const { index } = locateSection(content, sectionId);
  const result = sectionSchema.safeParse(candidate);
  if (!result.success) {
    throw InvalidEditError.fromZod(result.error);
  }
  if (result.data.id !== sectionId) {
    throw new InvalidEditError('A section edit cannot change the section id');
  }
  return { ...content, sections: content.sections.with(index, result.data) };
}

/** Moves a section to a new position; the other sections keep their relative order. */
export function moveSection(
  content: DocumentContent,
  sectionId: SectionId,
  toIndex: number,
): DocumentContent {
  const { section, index: fromIndex } = locateSection(content, sectionId);
  if (!Number.isInteger(toIndex) || toIndex < 0 || toIndex >= content.sections.length) {
    throw new InvalidEditError(`Cannot move a section to position ${String(toIndex)}`);
  }
  const sections = content.sections.toSpliced(fromIndex, 1).toSpliced(toIndex, 0, section);
  return { ...content, sections };
}

export function setSectionVisibility(
  content: DocumentContent,
  sectionId: SectionId,
  visible: boolean,
): DocumentContent {
  return replaceSection(content, sectionId, { ...getSection(content, sectionId), visible });
}
