import { describe, expect, it } from 'vitest';

import { EntryNotFoundError, InvalidEditError } from '../document/errors.ts';
import { getEntrySection } from '../document/operations/sections.ts';
import { entryIdSchema } from '../model/ids.ts';
import {
  aDocumentContent,
  aDocumentEntry,
  anEntrySection,
  aSummarySection,
  deepFreeze,
} from '../testing/index.ts';
import { AddEntryCommand, RemoveEntryCommand } from './entry-commands.ts';

const first = aDocumentEntry('projects');
const second = aDocumentEntry('projects');
const projects = anEntrySection('projects', { entries: [first, second] });
const summary = aSummarySection();
const content = deepFreeze(aDocumentContent({ sections: [summary, projects] }));
const entryIds = (result: typeof content) =>
  getEntrySection(result, projects.id).entries.map((entry) => entry.id);

describe('AddEntryCommand', () => {
  const added = aDocumentEntry('projects');

  it('appends by default, and undo removes the entry again', () => {
    const command = AddEntryCommand.create(content, { sectionId: projects.id, entry: added });

    const executed = command.execute(content);

    expect(entryIds(executed)).toEqual([first.id, second.id, added.id]);
    expect(command.undo(executed)).toEqual(content);
  });

  it('inserts at a given position', () => {
    const command = AddEntryCommand.create(content, {
      sectionId: projects.id,
      entry: added,
      index: 0,
    });

    expect(entryIds(command.execute(content))).toEqual([added.id, first.id, second.id]);
  });

  it('is labelled after the kind of entry', () => {
    const command = AddEntryCommand.create(content, { sectionId: projects.id, entry: added });

    expect(command.label).toBe('Add project');
  });

  it('cannot add entries to the summary', () => {
    expect(() => AddEntryCommand.create(content, { sectionId: summary.id, entry: added })).toThrow(
      InvalidEditError,
    );
  });

  it('rejects an entry of another kind when executed', () => {
    const skill = aDocumentEntry('skills');
    const command = AddEntryCommand.create(content, { sectionId: projects.id, entry: skill });

    expect(() => command.execute(content)).toThrow(InvalidEditError);
  });
});

describe('RemoveEntryCommand', () => {
  it('removes the entry, and undo restores it at the same position', () => {
    const command = RemoveEntryCommand.create(content, {
      sectionId: projects.id,
      entryId: first.id,
    });

    const executed = command.execute(content);

    expect(entryIds(executed)).toEqual([second.id]);
    expect(command.undo(executed)).toEqual(content);
    expect(command.label).toBe('Remove project');
  });

  it('throws for an unknown entry', () => {
    const entryId = entryIdSchema.parse('missing');

    expect(() => RemoveEntryCommand.create(content, { sectionId: projects.id, entryId })).toThrow(
      EntryNotFoundError,
    );
  });
});
