import { describe, expect, it } from 'vitest';

import { InvalidEditError } from '../document/errors.ts';
import { MAX_APPLICATION_NOTES } from '../model/document-content.ts';
import { aDocumentContent, deepFreeze } from '../testing/index.ts';
import { CommandHistory } from './command-history.ts';
import { SetApplicationContextCommand } from './set-application-context-command.ts';
import { MERGE_WINDOW_MS } from './update-field-command.ts';

const content = deepFreeze(
  aDocumentContent({ application: { company: 'Acme', role: 'Intern', notes: '' } }),
);

describe('SetApplicationContextCommand', () => {
  it('changes only the given fields, and undo restores the document exactly', () => {
    const command = SetApplicationContextCommand.create(content, {
      changes: { company: 'Spotify' },
    });

    const executed = command.execute(content);

    expect(executed.application).toEqual({ company: 'Spotify', role: 'Intern', notes: '' });
    expect(command.undo(executed)).toEqual(content);
  });

  it.each([
    [{ company: 'Spotify' }, 'Edit target company'],
    [{ notes: 'Job post' }, 'Edit application notes'],
    [{ company: 'Spotify', role: 'Backend Intern' }, 'Edit application'],
  ])('labels %j as "%s"', (changes, label) => {
    expect(SetApplicationContextCommand.create(content, { changes }).label).toBe(label);
  });

  it('rejects an invalid value when created', () => {
    const create = () =>
      SetApplicationContextCommand.create(content, {
        changes: { notes: 'x'.repeat(MAX_APPLICATION_NOTES + 1) },
      });

    expect(create).toThrow(InvalidEditError);
  });

  it('merges typing in the same field into one undo step', () => {
    const typed = ['S', 'Sp', 'Spo'].reduce(
      (state, company, index) =>
        state.history.execute(
          SetApplicationContextCommand.create(state.content, {
            changes: { company },
            at: index * 100,
          }),
          state.content,
        ),
      { history: CommandHistory.empty(), content },
    );

    const undone = typed.history.undo(typed.content);

    expect(typed.content.application.company).toBe('Spo');
    expect(undone.content).toEqual(content);
    expect(undone.history.canUndo).toBe(false);
  });

  it('keeps edits of different fields, or far apart in time, as separate steps', () => {
    const company = SetApplicationContextCommand.create(content, {
      changes: { company: 'Spotify' },
      at: 0,
    });
    const role = SetApplicationContextCommand.create(content, { changes: { role: 'Dev' }, at: 10 });
    const later = SetApplicationContextCommand.create(content, {
      changes: { company: 'Spotify AB' },
      at: MERGE_WINDOW_MS + 1,
    });

    expect(company.mergeWith(role)).toBeUndefined();
    expect(company.mergeWith(later)).toBeUndefined();
  });
});
