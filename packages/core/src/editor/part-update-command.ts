import type { DocumentContent } from '../model/document-content.ts';
import type { Command } from './command.ts';
import { MERGE_WINDOW_MS } from './update-field-command.ts';

/** The parts of a document that are a small record of settings, replaced as a whole. */
export type DocumentPart = 'application' | 'theme';

export type PartField<K extends DocumentPart> = keyof DocumentContent[K] & string;

export interface PartChange<K extends DocumentPart> {
  readonly before: DocumentContent[K];
  readonly after: DocumentContent[K];
  /** The fields that changed, sorted. Only edits of the same fields merge. */
  readonly fields: readonly PartField<K>[];
  /** When the edit happened, in milliseconds. */
  readonly at: number;
}

/**
 * Changes some fields of one part of the document: the shared core of
 * SetApplicationContextCommand and UpdateThemeCommand (the Template Method
 * pattern). This class does execute, undo and merging; each subclass names
 * the edit and validates it when it is created.
 */
export abstract class PartUpdateCommand<K extends DocumentPart> implements Command {
  abstract readonly label: string;

  protected constructor(
    private readonly part: K,
    protected readonly change: PartChange<K>,
  ) {}

  execute(content: DocumentContent): DocumentContent {
    return { ...content, [this.part]: this.change.after };
  }

  undo(content: DocumentContent): DocumentContent {
    return { ...content, [this.part]: this.change.before };
  }

  /**
   * Merges quick edits of the same fields (typing, dragging a color picker):
   * keeps the first `before` and the last `after`.
   */
  mergeWith(next: Command): Command | undefined {
    if (
      !(next instanceof PartUpdateCommand) ||
      next.part !== this.part ||
      next.change.fields.join() !== this.change.fields.join() ||
      next.change.at - this.change.at > MERGE_WINDOW_MS
    ) {
      return undefined;
    }
    const { after, at } = (next as PartUpdateCommand<K>).change;
    return this.withChange({ ...this.change, after, at });
  }

  /** A command of the same class for another change; used when merging. */
  protected abstract withChange(change: PartChange<K>): PartUpdateCommand<K>;
}

/** "Edit target company" for one field, `whole` ("Edit application") for several. */
export function labelForFields<F extends string>(
  fields: readonly F[],
  labels: Readonly<Record<F, string>>,
  whole: string,
): string {
  const [only, ...others] = fields;
  return only !== undefined && others.length === 0 ? labels[only] : whole;
}

/** The fields of `changes`, sorted, so the same edit always has the same key. */
export function changedFields<T extends object>(changes: Partial<T>): (keyof T & string)[] {
  return (Object.keys(changes) as (keyof T & string)[]).sort();
}
