import type { SectionId } from '@resume-builder/core';

/** What the form panel shows. */
export type EditorSelection =
  | { kind: 'application' }
  | { kind: 'personal' }
  | { kind: 'design' }
  | { kind: 'section'; sectionId: SectionId };

export const PERSONAL: EditorSelection = { kind: 'personal' };
