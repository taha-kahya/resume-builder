import type { DocumentContent } from '../model/document-content.ts';

/**
 * One reversible edit to a document (the Command pattern).
 * Commands are immutable and pure: execute and undo return new content and never
 * mutate their input. A command captures the state it needs when it is created.
 */
export interface Command {
  /** Names the edit for the user, e.g. in "Undo Edit position". */
  readonly label: string;
  execute(content: DocumentContent): DocumentContent;
  undo(content: DocumentContent): DocumentContent;
  /**
   * Combines this command with the one executed right after it into a single
   * undo step, e.g. consecutive keystrokes in one field. Undefined if they don't merge.
   */
  mergeWith?(next: Command): Command | undefined;
}
