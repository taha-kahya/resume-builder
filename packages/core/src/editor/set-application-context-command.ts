import { setApplicationContext } from '../document/operations/application.ts';
import type { ApplicationContext, DocumentContent } from '../model/document-content.ts';
import type { Command } from './command.ts';
import { MERGE_WINDOW_MS } from './update-field-command.ts';

export interface ApplicationContextUpdate {
  /** The fields to change; the others keep their value. */
  changes: Partial<ApplicationContext>;
  /** When the edit happened, in milliseconds; decides merging. Defaults to now. */
  at?: number;
}

type ApplicationField = keyof ApplicationContext;

const FIELD_LABELS: Readonly<Record<ApplicationField, string>> = {
  company: 'target company',
  role: 'target role',
  notes: 'application notes',
};

interface ApplicationChange {
  readonly before: ApplicationContext;
  readonly after: ApplicationContext;
  readonly fields: readonly ApplicationField[];
  readonly at: number;
}

/**
 * Sets the target company, role or notes. Undoable like any edit, so changing the
 * company (which every {{company}} placeholder shows) can be taken back in one step.
 */
export class SetApplicationContextCommand implements Command {
  readonly label: string;

  private constructor(private readonly change: ApplicationChange) {
    const [only, ...others] = change.fields;
    this.label =
      only !== undefined && others.length === 0 ? `Edit ${FIELD_LABELS[only]}` : 'Edit application';
  }

  /** Captures the current context, so the command can undo itself. Validates the result. */
  static create(
    content: DocumentContent,
    { changes, at = Date.now() }: ApplicationContextUpdate,
  ): SetApplicationContextCommand {
    const before = content.application;
    const after = setApplicationContext(content, { ...before, ...changes }).application;
    const fields = (Object.keys(changes) as ApplicationField[]).sort();
    return new SetApplicationContextCommand({ before, after, fields, at });
  }

  execute(content: DocumentContent): DocumentContent {
    return { ...content, application: this.change.after };
  }

  undo(content: DocumentContent): DocumentContent {
    return { ...content, application: this.change.before };
  }

  /** Merges typing in the same field(s): keeps the first `before` and the last `after`. */
  mergeWith(next: Command): Command | undefined {
    if (
      !(next instanceof SetApplicationContextCommand) ||
      next.change.fields.join() !== this.change.fields.join() ||
      next.change.at - this.change.at > MERGE_WINDOW_MS
    ) {
      return undefined;
    }
    return new SetApplicationContextCommand({
      ...this.change,
      after: next.change.after,
      at: next.change.at,
    });
  }
}
