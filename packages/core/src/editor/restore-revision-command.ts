import type { DocumentMemento } from '../document/document-memento.ts';
import type { ResumeDocument } from '../document/resume-document.ts';
import type { DocumentContent } from '../model/document-content.ts';
import type { Command } from './command.ts';

/**
 * Replaces the whole content with a saved revision. The originator restores the
 * memento; the command keeps the content from before, so a restore can be undone
 * like any other edit (docs/decisions/0005-session-undo-vs-persisted-revisions.md).
 */
export class RestoreRevisionCommand implements Command {
  readonly label = 'Restore version';

  private constructor(
    private readonly before: DocumentContent,
    private readonly after: DocumentContent,
  ) {}

  static create(document: ResumeDocument, memento: DocumentMemento): RestoreRevisionCommand {
    return new RestoreRevisionCommand(document.content, document.restore(memento).content);
  }

  execute(): DocumentContent {
    return this.after;
  }

  undo(): DocumentContent {
    return this.before;
  }
}
