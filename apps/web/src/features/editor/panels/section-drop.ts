import { MoveSectionCommand, type DocumentContent, type SectionId } from '@resume-builder/core';

/**
 * The command for dropping a dragged section onto another one's place, or
 * undefined if it was dropped where it started (or outside the list).
 */
export function sectionDropCommand(
  document: DocumentContent,
  activeId: string,
  overId: string | undefined,
): MoveSectionCommand | undefined {
  const toIndex = document.sections.findIndex((section) => section.id === overId);
  const fromIndex = document.sections.findIndex((section) => section.id === activeId);
  if (toIndex === -1 || fromIndex === -1 || toIndex === fromIndex) {
    return undefined;
  }
  return MoveSectionCommand.create(document, { sectionId: activeId as SectionId, toIndex });
}
