import type { SectionId } from '@resume-builder/core';

/** What the form panel shows. */
export type EditorSelection = { kind: 'personal' } | { kind: 'section'; sectionId: SectionId };

export const PERSONAL: EditorSelection = { kind: 'personal' };
