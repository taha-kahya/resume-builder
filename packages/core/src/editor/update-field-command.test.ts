import { describe, expect, it } from 'vitest';

import { getEntry } from '../document/operations/entries.ts';
import type { EntryFieldPath, FieldPath } from '../document/operations/fields.ts';
import { InvalidEditError } from '../document/errors.ts';
import { profileEntryIdSchema } from '../model/ids.ts';
import {
  aDocumentContent,
  aDocumentEntry,
  aDocumentPersonal,
  anEntrySection,
  aSummarySection,
  deepFreeze,
} from '../testing/index.ts';
import { CommandHistory } from './command-history.ts';
import { MERGE_WINDOW_MS, UpdateFieldCommand } from './update-field-command.ts';

const source = { profileEntryId: profileEntryIdSchema.parse('profile-entry'), version: 1 };
const sourced = aDocumentEntry('experience', { source });
const overridden = aDocumentEntry('experience', { source, overriddenFields: ['position'] });
const local = aDocumentEntry('experience');
const experience = anEntrySection('experience', { entries: [sourced, overridden, local] });
const summary = aSummarySection();
const content = deepFreeze(
  aDocumentContent({
    personal: aDocumentPersonal({ source: { version: 1 } }),
    sections: [summary, experience],
  }),
);

const positionOf = (entryId: typeof sourced.id): EntryFieldPath => ({
  scope: 'entry',
  sectionId: experience.id,
  entryId,
  field: 'position',
});
const overridesOf = (result: typeof content, entryId: typeof sourced.id) =>
  getEntry(result, { sectionId: experience.id, entryId }).overriddenFields;

describe('UpdateFieldCommand', () => {
  it.each<[string, FieldPath, unknown]>([
    ['an entry field', positionOf(local.id), 'Staff Engineer'],
    ['a personal detail', { scope: 'personal', field: 'headline' }, 'Architect'],
    ['a section text', { scope: 'section', sectionId: summary.id, field: 'text' }, 'New'],
  ])('sets %s, and undo restores the document exactly', (_, path, value) => {
    const command = UpdateFieldCommand.create(content, { path, value });

    const executed = command.execute(content);

    expect(executed).not.toEqual(content);
    expect(command.undo(executed)).toEqual(content);
  });

  it('is labelled after the field', () => {
    const path: FieldPath = { scope: 'personal', field: 'fullName' };

    expect(UpdateFieldCommand.create(content, { path, value: 'x' }).label).toBe('Edit full name');
  });

  it('rejects an unknown field when created', () => {
    const path = { ...positionOf(local.id), field: 'salary' };

    expect(() => UpdateFieldCommand.create(content, { path, value: 'x' })).toThrow(
      InvalidEditError,
    );
  });

  it('rejects an invalid value when created, so it never reaches the history', () => {
    const path: FieldPath = { scope: 'personal', field: 'email' };

    expect(() => UpdateFieldCommand.create(content, { path, value: 'not-an-email' })).toThrow(
      InvalidEditError,
    );
  });

  describe('override tracking', () => {
    it('marks a field of a profile-sourced entry as overridden, and undo unmarks it', () => {
      const command = UpdateFieldCommand.create(content, {
        path: positionOf(sourced.id),
        value: 'Lead',
      });

      const executed = command.execute(content);
      expect(overridesOf(executed, sourced.id)).toEqual(['position']);
      expect(overridesOf(command.undo(executed), sourced.id)).toEqual([]);
    });

    it('keeps an existing override when undone', () => {
      const command = UpdateFieldCommand.create(content, {
        path: positionOf(overridden.id),
        value: 'Lead',
      });

      const undone = command.undo(command.execute(content));

      expect(overridesOf(undone, overridden.id)).toEqual(['position']);
    });

    it('does not mark entries that were not copied from the profile', () => {
      const command = UpdateFieldCommand.create(content, {
        path: positionOf(local.id),
        value: 'Lead',
      });

      expect(overridesOf(command.execute(content), local.id)).toEqual([]);
    });

    it('marks sourced personal details', () => {
      const path: FieldPath = { scope: 'personal', field: 'email' };
      const command = UpdateFieldCommand.create(content, { path, value: 'new@example.com' });

      expect(command.execute(content).personal.overriddenFields).toEqual(['email']);
    });
  });

  describe('merging', () => {
    const path = positionOf(sourced.id);
    const edit = (value: string, at: number) =>
      UpdateFieldCommand.create(content, { path, value, at });

    it('merges edits of the same field within the window', () => {
      const merged = edit('L', 0).mergeWith(edit('Lead', MERGE_WINDOW_MS));

      expect(merged?.undo(merged.execute(content))).toEqual(content);
      expect(merged && getEntry(merged.execute(content), path).data).toMatchObject({
        position: 'Lead',
      });
    });

    it('does not merge edits further apart than the window', () => {
      expect(edit('L', 0).mergeWith(edit('Lead', MERGE_WINDOW_MS + 1))).toBeUndefined();
    });

    it('does not merge edits of different fields', () => {
      const other = UpdateFieldCommand.create(content, {
        path: { ...path, field: 'company' },
        value: 'Globex',
        at: 0,
      });

      expect(edit('L', 0).mergeWith(other)).toBeUndefined();
    });

    it('turns typing into a single undo step that also clears the override', () => {
      const typed = ['L', 'Le', 'Lea', 'Lead'].reduce(
        (state, value, index) =>
          state.history.execute(
            UpdateFieldCommand.create(state.content, { path, value, at: index * 100 }),
            state.content,
          ),
        { history: CommandHistory.empty(), content },
      );

      const undone = typed.history.undo(typed.content);

      expect(undone.content).toEqual(content);
      expect(undone.history.canUndo).toBe(false);
    });
  });
});
