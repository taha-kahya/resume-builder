import { describe, expect, it } from 'vitest';

import type { DocumentContent } from '../model/document-content.ts';
import { aDocumentContent, deepFreeze } from '../testing/index.ts';
import type { Command } from './command.ts';
import { CommandHistory } from './command-history.ts';

/** Sets the target company; merges with a following SetCompany, like typing would. */
class SetCompany implements Command {
  readonly label = 'Set company';

  constructor(
    private readonly before: string,
    readonly after: string,
  ) {}

  execute(content: DocumentContent): DocumentContent {
    return { ...content, application: { ...content.application, company: this.after } };
  }

  undo(content: DocumentContent): DocumentContent {
    return { ...content, application: { ...content.application, company: this.before } };
  }

  mergeWith(next: Command): Command | undefined {
    return next instanceof SetCompany ? new SetCompany(this.before, next.after) : undefined;
  }
}

/** Sets the role; never merges. */
class SetRole implements Command {
  readonly label = 'Set role';

  constructor(
    private readonly before: string,
    private readonly after: string,
  ) {}

  execute(content: DocumentContent): DocumentContent {
    return { ...content, application: { ...content.application, role: this.after } };
  }

  undo(content: DocumentContent): DocumentContent {
    return { ...content, application: { ...content.application, role: this.before } };
  }
}

const initial = deepFreeze(aDocumentContent());
const roleOf = (content: DocumentContent) => content.application.role;
const companyOf = (content: DocumentContent) => content.application.company;

/** Executes commands in order and returns the final history and content. */
function run(commands: Command[], history = CommandHistory.empty(), content = initial) {
  return commands.reduce((state, command) => state.history.execute(command, state.content), {
    history,
    content,
  });
}

describe('CommandHistory', () => {
  it('starts with nothing to undo or redo', () => {
    const history = CommandHistory.empty();

    expect(history.canUndo).toBe(false);
    expect(history.canRedo).toBe(false);
    expect(history.undo(initial)).toEqual({ history, content: initial });
    expect(history.redo(initial)).toEqual({ history, content: initial });
  });

  it('executes, undoes and redoes a command', () => {
    const executed = run([new SetRole('', 'Engineer')]);
    expect(roleOf(executed.content)).toBe('Engineer');
    expect(executed.history.undoLabel).toBe('Set role');

    const undone = executed.history.undo(executed.content);
    expect(undone.content).toEqual(initial);
    expect(undone.history.redoLabel).toBe('Set role');

    const redone = undone.history.redo(undone.content);
    expect(redone.content).toEqual(executed.content);
    expect(redone.history.canRedo).toBe(false);
  });

  it('undoes several commands in reverse order', () => {
    const { history, content } = run([new SetRole('', 'A'), new SetRole('A', 'B')]);

    const once = history.undo(content);
    expect(roleOf(once.content)).toBe('A');
    expect(roleOf(once.history.undo(once.content).content)).toBe('');
  });

  it('clears the redo stack when a new command is executed', () => {
    const executed = run([new SetRole('', 'A')]);
    const undone = executed.history.undo(executed.content);

    const { history } = run([new SetRole('', 'B')], undone.history, undone.content);

    expect(history.canRedo).toBe(false);
  });

  it('merges consecutive mergeable commands into one undo step', () => {
    const { history, content } = run([
      new SetCompany('', 'S'),
      new SetCompany('S', 'Sp'),
      new SetCompany('Sp', 'Spotify'),
    ]);
    expect(companyOf(content)).toBe('Spotify');

    const undone = history.undo(content);
    expect(companyOf(undone.content)).toBe('');
    expect(undone.history.canUndo).toBe(false);
  });

  it('does not merge into a command that was undone and redone', () => {
    const executed = run([new SetCompany('', 'Acme')]);
    const undone = executed.history.undo(executed.content);
    const redone = undone.history.redo(undone.content);

    const { history, content } = run(
      [new SetCompany('Acme', 'Acme Inc')],
      redone.history,
      redone.content,
    );

    expect(companyOf(history.undo(content).content)).toBe('Acme');
  });

  it('does not merge commands that refuse to merge', () => {
    const { history, content } = run([new SetCompany('', 'Acme'), new SetRole('', 'Engineer')]);

    const undone = history.undo(content);
    expect(companyOf(undone.content)).toBe('Acme');
    expect(roleOf(undone.content)).toBe('');
  });

  it('keeps at most `limit` commands, dropping the oldest', () => {
    const { history, content } = run(
      [new SetRole('', 'A'), new SetRole('A', 'B'), new SetRole('B', 'C')],
      CommandHistory.empty(2),
    );

    const once = history.undo(content);
    const twice = once.history.undo(once.content);
    expect(roleOf(twice.content)).toBe('A');
    expect(twice.history.canUndo).toBe(false);
  });

  it('leaves the history unchanged when a command throws', () => {
    const failing: Command = {
      label: 'Fail',
      execute: () => {
        throw new Error('invalid edit');
      },
      undo: (content) => content,
    };
    const history = CommandHistory.empty();

    expect(() => history.execute(failing, initial)).toThrow('invalid edit');
    expect(history.canUndo).toBe(false);
  });

  it.each([0, -1, 1.5])('rejects a limit of %d', (limit) => {
    expect(() => CommandHistory.empty(limit)).toThrow(RangeError);
  });
});
