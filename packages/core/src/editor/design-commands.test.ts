import { describe, expect, it } from 'vitest';

import { InvalidEditError } from '../document/errors.ts';
import type { LayoutId } from '../model/document-content.ts';
import { aDocumentContent, aTheme, deepFreeze } from '../testing/index.ts';
import { CommandHistory } from './command-history.ts';
import { SetLayoutCommand, UpdateThemeCommand } from './design-commands.ts';
import { SetApplicationContextCommand } from './set-application-context-command.ts';
import { MERGE_WINDOW_MS } from './update-field-command.ts';

const content = deepFreeze(
  aDocumentContent({
    layout: { id: 'single-column' },
    theme: aTheme({ fontFamily: 'inter', accentColor: '#2b4c7e', baseFontSize: 10.5 }),
  }),
);

describe('SetLayoutCommand', () => {
  it('switches the layout, and undo restores the document exactly', () => {
    const command = SetLayoutCommand.create(content, 'two-column');

    const executed = command.execute(content);

    expect(executed.layout).toEqual({ id: 'two-column' });
    expect(executed.sections).toBe(content.sections);
    expect(command.undo(executed)).toEqual(content);
    expect(command.label).toBe('Change layout');
  });

  it('rejects an unknown layout when created', () => {
    expect(() => SetLayoutCommand.create(content, 'three-column' as LayoutId)).toThrow(
      InvalidEditError,
    );
  });
});

describe('UpdateThemeCommand', () => {
  it('changes only the given settings, and undo restores the document exactly', () => {
    const command = UpdateThemeCommand.create(content, { changes: { fontFamily: 'source-serif' } });

    const executed = command.execute(content);

    expect(executed.theme).toEqual({ ...content.theme, fontFamily: 'source-serif' });
    expect(command.undo(executed)).toEqual(content);
  });

  it.each([
    [{ accentColor: '#7e2b4c' }, 'Change accent color'],
    [{ baseFontSize: 11 }, 'Change font size'],
    [{ spacing: 'compact' as const }, 'Change spacing'],
    [{ fontFamily: 'source-serif' as const, baseFontSize: 11 }, 'Change theme'],
  ])('labels %j as "%s"', (changes, label) => {
    expect(UpdateThemeCommand.create(content, { changes }).label).toBe(label);
  });

  it.each([
    ['a color that is not hex', { accentColor: 'blue' }],
    ['a font size out of range', { baseFontSize: 20 }],
  ])('rejects %s when created', (_, changes) => {
    expect(() => UpdateThemeCommand.create(content, { changes })).toThrow(InvalidEditError);
  });

  it('merges dragging the color picker into one undo step', () => {
    const dragged = ['#300000', '#600000', '#900000'].reduce(
      (state, accentColor, index) =>
        state.history.execute(
          UpdateThemeCommand.create(state.content, { changes: { accentColor }, at: index * 50 }),
          state.content,
        ),
      { history: CommandHistory.empty(), content },
    );

    const undone = dragged.history.undo(dragged.content);

    expect(dragged.content.theme.accentColor).toBe('#900000');
    expect(undone.content).toEqual(content);
    expect(undone.history.canUndo).toBe(false);
  });

  it('does not merge with other settings, edits far apart, or application edits', () => {
    const color = UpdateThemeCommand.create(content, {
      changes: { accentColor: '#300000' },
      at: 0,
    });

    expect(
      color.mergeWith(
        UpdateThemeCommand.create(content, { changes: { baseFontSize: 11 }, at: 10 }),
      ),
    ).toBeUndefined();
    expect(
      color.mergeWith(
        UpdateThemeCommand.create(content, {
          changes: { accentColor: '#600000' },
          at: MERGE_WINDOW_MS + 1,
        }),
      ),
    ).toBeUndefined();
    expect(
      color.mergeWith(
        SetApplicationContextCommand.create(content, { changes: { company: 'X' }, at: 10 }),
      ),
    ).toBeUndefined();
  });
});
