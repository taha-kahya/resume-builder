import {
  insertEntry,
  locateEntry,
  removeEntry,
  type EntryInsertion,
  type EntryLocation,
} from '../document/operations/entries.ts';
import { getEntrySection } from '../document/operations/sections.ts';
import type { DocumentContent, DocumentEntry } from '../model/document-content.ts';
import type { SectionId } from '../model/ids.ts';
import type { Command } from './command.ts';
import { ENTRY_LABELS } from './entry-labels.ts';

export interface NewEntry {
  sectionId: SectionId;
  entry: DocumentEntry;
  /** Where to insert it; defaults to after the last entry. */
  index?: number;
}

/** Adds an entry to a section. */
export class AddEntryCommand implements Command {
  private constructor(
    readonly label: string,
    private readonly insertion: EntryInsertion,
  ) {}

  static create(content: DocumentContent, { sectionId, entry, index }: NewEntry): AddEntryCommand {
    const section = getEntrySection(content, sectionId);
    const insertion = { sectionId, entry, index: index ?? section.entries.length };
    return new AddEntryCommand(`Add ${ENTRY_LABELS[section.kind]}`, insertion);
  }

  execute(content: DocumentContent): DocumentContent {
    return insertEntry(content, this.insertion);
  }

  undo(content: DocumentContent): DocumentContent {
    const { sectionId, entry } = this.insertion;
    return removeEntry(content, { sectionId, entryId: entry.id });
  }
}

/** Removes an entry; undo puts it back at the same position. */
export class RemoveEntryCommand implements Command {
  private constructor(
    readonly label: string,
    private readonly removed: EntryInsertion,
  ) {}

  /** Captures the entry and its position, so undo can restore both. */
  static create(content: DocumentContent, location: EntryLocation): RemoveEntryCommand {
    const section = getEntrySection(content, location.sectionId);
    const { entry, index } = locateEntry(section, location.entryId);
    const removed = { sectionId: location.sectionId, entry, index };
    return new RemoveEntryCommand(`Remove ${ENTRY_LABELS[section.kind]}`, removed);
  }

  execute(content: DocumentContent): DocumentContent {
    const { sectionId, entry } = this.removed;
    return removeEntry(content, { sectionId, entryId: entry.id });
  }

  undo(content: DocumentContent): DocumentContent {
    return insertEntry(content, this.removed);
  }
}
