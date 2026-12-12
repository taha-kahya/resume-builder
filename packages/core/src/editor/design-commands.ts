import { setLayout, setTheme } from '../document/operations/design.ts';
import type { DocumentContent, LayoutId, Theme } from '../model/document-content.ts';
import type { Command } from './command.ts';
import {
  changedFields,
  labelForFields,
  PartUpdateCommand,
  type PartChange,
} from './part-update-command.ts';

/** Switches the layout. The content stays the same, so switching back restores the page. */
export class SetLayoutCommand implements Command {
  readonly label = 'Change layout';

  private constructor(
    private readonly before: LayoutId,
    private readonly after: LayoutId,
  ) {}

  static create(content: DocumentContent, layoutId: LayoutId): SetLayoutCommand {
    return new SetLayoutCommand(content.layout.id, setLayout(content, layoutId).layout.id);
  }

  execute(content: DocumentContent): DocumentContent {
    return { ...content, layout: { id: this.after } };
  }

  undo(content: DocumentContent): DocumentContent {
    return { ...content, layout: { id: this.before } };
  }
}

export interface ThemeUpdate {
  /** The settings to change; the others keep their value. */
  changes: Partial<Theme>;
  /** When the edit happened, in milliseconds; decides merging. Defaults to now. */
  at?: number;
}

const FIELD_LABELS: Readonly<Record<keyof Theme, string>> = {
  fontFamily: 'Change font',
  accentColor: 'Change accent color',
  baseFontSize: 'Change font size',
  spacing: 'Change spacing',
};

/** Changes the font, accent color, font size or spacing. Dragging a color picker is one step. */
export class UpdateThemeCommand extends PartUpdateCommand<'theme'> {
  readonly label = labelForFields(this.change.fields, FIELD_LABELS, 'Change theme');

  private constructor(change: PartChange<'theme'>) {
    super('theme', change);
  }

  /** Captures the current theme, so the command can undo itself. Validates the result. */
  static create(
    content: DocumentContent,
    { changes, at = Date.now() }: ThemeUpdate,
  ): UpdateThemeCommand {
    const before = content.theme;
    const after = setTheme(content, { ...before, ...changes }).theme;
    return new UpdateThemeCommand({ before, after, fields: changedFields(changes), at });
  }

  protected withChange(change: PartChange<'theme'>): UpdateThemeCommand {
    return new UpdateThemeCommand(change);
  }
}
