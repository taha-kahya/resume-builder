import { aDocumentContent, anEntrySection, aSummarySection } from '@resume-builder/core/testing';
import { describe, expect, it } from 'vitest';

import { sectionDropCommand } from './section-drop.ts';

const [summary, experience, skills] = [
  aSummarySection(),
  anEntrySection('experience'),
  anEntrySection('skills'),
];
const document = aDocumentContent({ sections: [summary, experience, skills] });

describe('sectionDropCommand', () => {
  it("moves the dragged section to the target's position", () => {
    const command = sectionDropCommand(document, skills.id, summary.id);

    expect(command?.execute(document).sections.map((section) => section.id)).toEqual([
      skills.id,
      summary.id,
      experience.id,
    ]);
  });

  it('does nothing when dropped in place or outside the list', () => {
    expect(sectionDropCommand(document, summary.id, summary.id)).toBeUndefined();
    expect(sectionDropCommand(document, summary.id, undefined)).toBeUndefined();
  });
});
