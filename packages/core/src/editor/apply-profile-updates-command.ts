import { fieldKey, getField, setField, type FieldPath } from '../document/operations/fields.ts';
import {
  isOverridden,
  setOverridden,
  type OverridablePath,
} from '../document/operations/overrides.ts';
import {
  setSourceVersion,
  sourceVersion,
  type SourcedPart,
} from '../document/operations/sources.ts';
import { InvalidEditError } from '../document/errors.ts';
import type { DocumentContent } from '../model/document-content.ts';
import type { PendingUpdate } from '../profile-sync/profile-updates.ts';
import type { Command } from './command.ts';

export interface ProfileUpdateSelection {
  /** The updates the user reviewed. Each part's source version is brought up to date. */
  readonly updates: readonly PendingUpdate[];
  /** The fields to take from the profile, among the updates' fields. The others keep their value. */
  readonly selected: readonly FieldPath[];
}

interface FieldSwap {
  readonly path: OverridablePath;
  readonly before: unknown;
  readonly after: unknown;
  readonly wasOverridden: boolean;
}

interface PartSwap {
  readonly part: SourcedPart;
  readonly versionBefore: number;
  readonly versionAfter: number;
  readonly fields: readonly FieldSwap[];
}

/**
 * Brings reviewed profile updates into the document in one undoable step
 * (docs/architecture/data-model.md#profile-sync). Selected fields take the profile's
 * value and stop being overridden; every reviewed part records the profile's version,
 * so the same updates aren't offered again. Unselected fields are never touched.
 */
export class ApplyProfileUpdatesCommand implements Command {
  readonly label = 'Apply profile updates';

  private constructor(private readonly parts: readonly PartSwap[]) {}

  /**
   * Captures the current values, so the command can undo itself. Throws
   * InvalidEditError for a selected field that isn't among the updates, or a value
   * that no longer fits the document, before anything runs.
   */
  static create(
    content: DocumentContent,
    { updates, selected }: ProfileUpdateSelection,
  ): ApplyProfileUpdatesCommand {
    const selectedKeys = new Set(selected.map(fieldKey));
    const offeredKeys = new Set(
      updates.flatMap(({ fields }) => fields.map((f) => fieldKey(f.path))),
    );
    const stray = [...selectedKeys].find((key) => !offeredKeys.has(key));
    if (stray !== undefined) {
      throw new InvalidEditError(`"${stray}" is not one of the profile updates`);
    }
    const command = new ApplyProfileUpdatesCommand(
      updates.map((update) => partSwap(content, update, selectedKeys)),
    );
    command.execute(content);
    return command;
  }

  execute(content: DocumentContent): DocumentContent {
    return this.parts.reduce((result, swap) => swapPart(result, swap, 'execute'), content);
  }

  undo(content: DocumentContent): DocumentContent {
    return this.parts.reduceRight((result, swap) => swapPart(result, swap, 'undo'), content);
  }
}

function partSwap(
  content: DocumentContent,
  { target, version, fields }: PendingUpdate,
  selectedKeys: ReadonlySet<string>,
): PartSwap {
  const versionBefore = sourceVersion(content, target);
  if (versionBefore === null) {
    throw new InvalidEditError('Only a part copied from the profile can take profile updates');
  }
  return {
    part: target,
    versionBefore,
    versionAfter: version,
    fields: fields
      .filter(({ path }) => selectedKeys.has(fieldKey(path)))
      .map(({ path, incoming }) => ({
        path,
        before: getField(content, path),
        after: incoming,
        wasOverridden: isOverridden(content, path),
      })),
  };
}

function swapPart(
  content: DocumentContent,
  { part, versionBefore, versionAfter, fields }: PartSwap,
  direction: 'execute' | 'undo',
): DocumentContent {
  const executing = direction === 'execute';
  const withFields = fields.reduce(
    (result, field) =>
      setOverridden(
        setField(result, field.path, executing ? field.after : field.before),
        field.path,
        executing ? false : field.wasOverridden,
      ),
    content,
  );
  return setSourceVersion(withFields, part, executing ? versionAfter : versionBefore);
}
