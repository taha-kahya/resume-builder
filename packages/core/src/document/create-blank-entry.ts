import {
  DOCUMENT_ENTRY_SCHEMAS,
  type DocumentEntry,
  type EntrySectionKind,
} from '../model/document-content.ts';
import { ENTRY_KIND_OF_SECTION } from '../model/entry-kinds.ts';
import { emptyProfileEntryData } from '../model/profile.ts';
import type { IdGenerator } from '../shared/id-generator.ts';

/** A new, empty entry for a section, not linked to the profile. */
export function createBlankEntry(kind: EntrySectionKind, newId: IdGenerator): DocumentEntry {
  return DOCUMENT_ENTRY_SCHEMAS[kind].parse({
    id: newId(),
    data: emptyProfileEntryData(ENTRY_KIND_OF_SECTION[kind]),
    source: null,
    overriddenFields: [],
  });
}
