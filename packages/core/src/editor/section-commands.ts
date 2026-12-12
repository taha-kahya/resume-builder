import {
  locateSection,
  moveSection,
  setSectionVisibility,
} from '../document/operations/sections.ts';
import type { DocumentContent } from '../model/document-content.ts';
import type { SectionId } from '../model/ids.ts';
import type { Command } from './command.ts';

export interface SectionMove {
  sectionId: SectionId;
  toIndex: number;
}

/** Moves a section to another position; undo moves it back. */
export class MoveSectionCommand implements Command {
  readonly label = 'Move section';

  private constructor(
    private readonly move: SectionMove,
    private readonly fromIndex: number,
  ) {}

  static create(content: DocumentContent, move: SectionMove): MoveSectionCommand {
    return new MoveSectionCommand(move, locateSection(content, move.sectionId).index);
  }

  execute(content: DocumentContent): DocumentContent {
    return moveSection(content, this.move.sectionId, this.move.toIndex);
  }

  undo(content: DocumentContent): DocumentContent {
    return moveSection(content, this.move.sectionId, this.fromIndex);
  }
}

export interface SectionVisibility {
  sectionId: SectionId;
  visible: boolean;
}

/** Shows or hides a section in the rendered CV; its content is kept either way. */
export class SetSectionVisibilityCommand implements Command {
  readonly label: string;

  private constructor(
    private readonly change: SectionVisibility,
    private readonly wasVisible: boolean,
  ) {
    this.label = change.visible ? 'Show section' : 'Hide section';
  }

  static create(content: DocumentContent, change: SectionVisibility): SetSectionVisibilityCommand {
    const { section } = locateSection(content, change.sectionId);
    return new SetSectionVisibilityCommand(change, section.visible);
  }

  execute(content: DocumentContent): DocumentContent {
    return setSectionVisibility(content, this.change.sectionId, this.change.visible);
  }

  undo(content: DocumentContent): DocumentContent {
    return setSectionVisibility(content, this.change.sectionId, this.wasVisible);
  }
}
