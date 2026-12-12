import type { DocumentContent } from '../model/document-content.ts';
import type { Command } from './command.ts';

export const DEFAULT_HISTORY_LIMIT = 100;

export interface HistoryResult {
  history: CommandHistory;
  content: DocumentContent;
}

interface HistoryState {
  /** Executed commands, oldest first. */
  readonly past: readonly Command[];
  /** Undone commands, next to redo first. */
  readonly future: readonly Command[];
  readonly limit: number;
  /** Only an execute directly after another execute may merge into it. */
  readonly lastActionWasExecute: boolean;
}

/**
 * Undo and redo stacks (the Command pattern's invoker). Immutable: every
 * operation returns a new history along with the resulting content.
 */
export class CommandHistory {
  private constructor(private readonly state: HistoryState) {}

  static empty(limit = DEFAULT_HISTORY_LIMIT): CommandHistory {
    if (!Number.isInteger(limit) || limit < 1) {
      throw new RangeError(`History limit must be a positive integer, got ${String(limit)}`);
    }
    return new CommandHistory({ past: [], future: [], limit, lastActionWasExecute: false });
  }

  get canUndo(): boolean {
    return this.state.past.length > 0;
  }

  get canRedo(): boolean {
    return this.state.future.length > 0;
  }

  /** Label of the command undo would revert, for "Undo …" tooltips. */
  get undoLabel(): string | undefined {
    return this.state.past.at(-1)?.label;
  }

  get redoLabel(): string | undefined {
    return this.state.future[0]?.label;
  }

  /** Runs a command. Clears the redo stack; drops the oldest command past the limit. */
  execute(command: Command, content: DocumentContent): HistoryResult {
    const result = command.execute(content);
    return {
      history: this.with({ past: this.pastAfter(command), future: [] }, true),
      content: result,
    };
  }

  undo(content: DocumentContent): HistoryResult {
    const command = this.state.past.at(-1);
    if (command === undefined) {
      return { history: this, content };
    }
    const history = this.with(
      { past: this.state.past.slice(0, -1), future: [command, ...this.state.future] },
      false,
    );
    return { history, content: command.undo(content) };
  }

  redo(content: DocumentContent): HistoryResult {
    const [command, ...future] = this.state.future;
    if (command === undefined) {
      return { history: this, content };
    }
    const history = this.with({ past: [...this.state.past, command], future }, false);
    return { history, content: command.execute(content) };
  }

  private pastAfter(command: Command): readonly Command[] {
    const { past, limit, lastActionWasExecute } = this.state;
    const merged = lastActionWasExecute ? past.at(-1)?.mergeWith?.(command) : undefined;
    if (merged !== undefined) {
      return [...past.slice(0, -1), merged];
    }
    return [...past, command].slice(-limit);
  }

  private with(
    stacks: Pick<HistoryState, 'past' | 'future'>,
    lastActionWasExecute: boolean,
  ): CommandHistory {
    return new CommandHistory({ ...this.state, ...stacks, lastActionWasExecute });
  }
}
