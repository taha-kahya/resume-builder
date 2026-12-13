import type { DocumentContent, DocumentEntry, Section } from '../model/document-content.ts';
import { entryIdSchema, sectionIdSchema } from '../model/ids.ts';
import type { IdGenerator } from '../shared/id-generator.ts';

/**
 * The same content with a new id for every section and entry. Everything else,
 * including links to profile entries, is kept. Returns new section and entry
 * objects, but shares what is inside them: deep-copy the content first.
 */
export function withNewIds(content: DocumentContent, newId: IdGenerator): DocumentContent {
  return {
    ...content,
    sections: content.sections.map((section) => sectionWithNewIds(section, newId)),
  };
}

function sectionWithNewIds(section: Section, newId: IdGenerator): Section {
  const id = sectionIdSchema.parse(newId());
  if (section.kind === 'summary') {
    return { ...section, id };
  }
  const entries = section.entries.map((entry: DocumentEntry) => ({
    ...entry,
    id: entryIdSchema.parse(newId()),
  }));
  // The entries keep their kind; TypeScript can't relate the mapped array to it.
  return { ...section, id, entries } as Section;
}
