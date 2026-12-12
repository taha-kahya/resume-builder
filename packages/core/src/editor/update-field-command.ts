import { getField, isSameField, setField, type FieldPath } from '../document/operations/fields.ts';
import {
  isOverridable,
  isOverridden,
  isSourced,
  setOverridden,
  type OverridablePath,
} from '../document/operations/overrides.ts';
import type { DocumentContent } from '../model/document-content.ts';
import type { Command } from './command.ts';

/** Edits of the same field closer together than this become one undo step. */
export const MERGE_WINDOW_MS = 1000;

export interface FieldUpdate {
  path: FieldPath;
  value: unknown;
  /** When the edit happened, in milliseconds; decides merging. Defaults to now. */
  at?: number;
}

interface FieldChange {
  readonly path: FieldPath;
  readonly before: unknown;
  readonly after: unknown;
  readonly at: number;
  /** Set when this edit marks a profile-sourced field as overridden (and undo unmarks it). */
  readonly overridePath: OverridablePath | null;
}

/** Sets one field: a personal detail, a section's title or text, or an entry field. */
export class UpdateFieldCommand implements Command {
  readonly label: string;

  private constructor(private readonly change: FieldChange) {
    this.label = `Edit ${humanize(change.path.field)}`;
  }

  /**
   * Captures the field's current value, so the command can undo itself.
   * Throws InvalidEditError if the value is invalid, before anything runs.
   */
  static create(
    content: DocumentContent,
    { path, value, at = Date.now() }: FieldUpdate,
  ): UpdateFieldCommand {
    const before = getField(content, path);
    setField(content, path, value);
    const overridePath =
      isOverridable(path) && isSourced(content, path) && !isOverridden(content, path) ? path : null;
    return new UpdateFieldCommand({ path, before, after: value, at, overridePath });
  }

  execute(content: DocumentContent): DocumentContent {
    return this.apply(setField(content, this.change.path, this.change.after), true);
  }

  undo(content: DocumentContent): DocumentContent {
    return this.apply(setField(content, this.change.path, this.change.before), false);
  }

  /** Merges typing in the same field: keeps the first `before` and the last `after`. */
  mergeWith(next: Command): Command | undefined {
    if (
      !(next instanceof UpdateFieldCommand) ||
      !isSameField(this.change.path, next.change.path) ||
      next.change.at - this.change.at > MERGE_WINDOW_MS
    ) {
      return undefined;
    }
    return new UpdateFieldCommand({ ...this.change, after: next.change.after, at: next.change.at });
  }

  private apply(content: DocumentContent, overridden: boolean): DocumentContent {
    const { overridePath } = this.change;
    return overridePath === null ? content : setOverridden(content, overridePath, overridden);
  }
}

/** "fullName" → "full name". */
function humanize(field: string): string {
  return field.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
}
