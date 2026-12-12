import { describe, expect, it } from 'vitest';

import { InvalidEditError, SectionNotFoundError } from '../document/errors.ts';
import { sectionIdSchema } from '../model/ids.ts';
import { aDocumentContent, anEntrySection, aSummarySection, deepFreeze } from '../testing/index.ts';
import { MoveSectionCommand, SetSectionVisibilityCommand } from './section-commands.ts';

const summary = aSummarySection();
const education = anEntrySection('education');
const skills = anEntrySection('skills', { visible: false });
const content = deepFreeze(aDocumentContent({ sections: [summary, education, skills] }));
const ids = (result: typeof content) => result.sections.map((section) => section.id);

describe('MoveSectionCommand', () => {
  it('moves a section, and undo moves it back', () => {
    const command = MoveSectionCommand.create(content, { sectionId: skills.id, toIndex: 0 });

    const executed = command.execute(content);

    expect(ids(executed)).toEqual([skills.id, summary.id, education.id]);
    expect(command.undo(executed)).toEqual(content);
  });

  it('throws for an unknown section', () => {
    const sectionId = sectionIdSchema.parse('missing');

    expect(() => MoveSectionCommand.create(content, { sectionId, toIndex: 0 })).toThrow(
      SectionNotFoundError,
    );
  });

  it('rejects a position outside the document when executed', () => {
    const command = MoveSectionCommand.create(content, { sectionId: summary.id, toIndex: 3 });

    expect(() => command.execute(content)).toThrow(InvalidEditError);
  });
});

describe('SetSectionVisibilityCommand', () => {
  it('hides a section, and undo shows it again', () => {
    const command = SetSectionVisibilityCommand.create(content, {
      sectionId: education.id,
      visible: false,
    });

    const executed = command.execute(content);

    expect(executed.sections[1]?.visible).toBe(false);
    expect(command.undo(executed)).toEqual(content);
    expect(command.label).toBe('Hide section');
  });

  it('shows a hidden section', () => {
    const command = SetSectionVisibilityCommand.create(content, {
      sectionId: skills.id,
      visible: true,
    });

    expect(command.execute(content).sections[2]?.visible).toBe(true);
    expect(command.label).toBe('Show section');
  });
});
