import {
  AddEntryCommand,
  createBlankEntry,
  ENTRY_KIND_OF_SECTION,
  RemoveEntryCommand,
  type Section,
} from '@resume-builder/core';

import { ENTRY_KINDS } from '../../profile/index.ts';
import { Button } from '../../../shared/ui/index.ts';
import { CommandTextField } from '../fields/CommandTextField.tsx';
import { useEditor } from '../state/editor-context.ts';
import { EntryEditor } from './EntryEditor.tsx';

/** The selected section: its title, and its text or entries. */
export function SectionPanel({ section }: { section: Section }) {
  const { document, execute } = useEditor();
  const titlePath = { scope: 'section', sectionId: section.id, field: 'title' } as const;

  return (
    <div className="flex flex-col gap-5">
      <h2 className="font-serif text-2xl">{section.title || 'Untitled section'}</h2>
      <CommandTextField path={titlePath} label="Section title" />
      {section.kind === 'summary' ? (
        <CommandTextField
          path={{ ...titlePath, field: 'text' }}
          label="Summary"
          placeholder="Two or three sentences about what you do and what you're looking for."
          multiline
        />
      ) : (
        <>
          {section.entries.length === 0 && (
            <p className="text-ink-muted">No entries in this section yet.</p>
          )}
          <div className="flex flex-col gap-3">
            {section.entries.map((entry) => (
              <EntryEditor
                key={entry.id}
                section={section}
                entry={entry}
                onRemove={() => {
                  execute(
                    RemoveEntryCommand.create(document, {
                      sectionId: section.id,
                      entryId: entry.id,
                    }),
                  );
                }}
              />
            ))}
          </div>
          <Button
            className="self-start"
            onClick={() => {
              execute(
                AddEntryCommand.create(document, {
                  sectionId: section.id,
                  entry: createBlankEntry(section.kind, () => crypto.randomUUID()),
                }),
              );
            }}
          >
            Add {ENTRY_KINDS[ENTRY_KIND_OF_SECTION[section.kind]].singular}
          </Button>
        </>
      )}
    </div>
  );
}
