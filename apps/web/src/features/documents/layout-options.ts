import type { LayoutId } from '@resume-builder/core';

export interface LayoutOption {
  name: string;
  description: string;
}

/** How each layout is offered to the user. */
export const LAYOUT_OPTIONS: Readonly<Record<LayoutId, LayoutOption>> = {
  'single-column': {
    name: 'Classic',
    description:
      'One column, top to bottom. Reads well everywhere, including applicant tracking systems.',
  },
  'two-column': {
    name: 'Sidebar',
    description: 'Contact details and skills in a sidebar, experience in the main column.',
  },
};
