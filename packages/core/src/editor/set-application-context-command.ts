import { setApplicationContext } from '../document/operations/application.ts';
import type { ApplicationContext, DocumentContent } from '../model/document-content.ts';
import {
  changedFields,
  labelForFields,
  PartUpdateCommand,
  type PartChange,
} from './part-update-command.ts';

export interface ApplicationContextUpdate {
  /** The fields to change; the others keep their value. */
  changes: Partial<ApplicationContext>;
  /** When the edit happened, in milliseconds; decides merging. Defaults to now. */
  at?: number;
}

const FIELD_LABELS: Readonly<Record<keyof ApplicationContext, string>> = {
  company: 'Edit target company',
  role: 'Edit target role',
  notes: 'Edit application notes',
};

/**
 * Sets the target company, role or notes. Undoable like any edit, so changing the
 * company (which every {{company}} placeholder shows) can be taken back in one step.
 */
export class SetApplicationContextCommand extends PartUpdateCommand<'application'> {
  readonly label = labelForFields(this.change.fields, FIELD_LABELS, 'Edit application');

  private constructor(change: PartChange<'application'>) {
    super('application', change);
  }

  /** Captures the current context, so the command can undo itself. Validates the result. */
  static create(
    content: DocumentContent,
    { changes, at = Date.now() }: ApplicationContextUpdate,
  ): SetApplicationContextCommand {
    const before = content.application;
    const after = setApplicationContext(content, { ...before, ...changes }).application;
    return new SetApplicationContextCommand({ before, after, fields: changedFields(changes), at });
  }

  protected withChange(change: PartChange<'application'>): SetApplicationContextCommand {
    return new SetApplicationContextCommand(change);
  }
}
