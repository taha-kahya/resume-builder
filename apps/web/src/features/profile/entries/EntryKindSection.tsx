import {
  emptyProfileEntryData,
  type NewProfileEntry,
  type ProfileEntry,
  type ProfileEntryKind,
} from '@resume-builder/core';
import { useId, useState } from 'react';

import { Button, Card } from '../../../shared/ui/index.ts';
import { ENTRY_KINDS } from './entry-kinds.ts';
import { EntryForm } from './EntryForm.tsx';
import { EntryRow } from './EntryRow.tsx';
import { useEntryMutations } from './use-entry-mutations.ts';

export interface EntryKindSectionProps {
  kind: ProfileEntryKind;
  /** The entries of this kind, in order. */
  entries: readonly ProfileEntry[];
}

/** What the section's form is open for, if anything. */
type Editing = { mode: 'add' } | { mode: 'edit'; id: string } | null;

/** One kind of entry on the profile page: its list, plus adding, editing and reordering. */
export function EntryKindSection({ kind, entries }: EntryKindSectionProps) {
  const { title, singular } = ENTRY_KINDS[kind];
  const headingId = useId();
  const [editing, setEditing] = useState<Editing>(null);
  const mutations = useEntryMutations();
  const close = () => {
    setEditing(null);
  };

  const isEditing = (id: string) => editing?.mode === 'edit' && editing.id === id;
  const isAdding = editing?.mode === 'add';

  const move = (index: number, offset: -1 | 1) => {
    const ids = entries.map((entry) => entry.id);
    const [moved] = ids.splice(index, 1);
    if (moved === undefined) {
      return;
    }
    ids.splice(index + offset, 0, moved);
    mutations.reorder.mutate({ kind, ids });
  };

  return (
    <Card role="region" aria-labelledby={headingId} className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 id={headingId} className="font-serif text-2xl">
          {title}
        </h2>
        {editing === null && (
          <Button
            onClick={() => {
              setEditing({ mode: 'add' });
            }}
          >
            Add {singular}
          </Button>
        )}
      </div>
      {entries.length === 0 && !isAdding && (
        <p className="text-ink-muted">No {singular} entries yet.</p>
      )}
      <ul>
        {entries.map((entry, index) =>
          isEditing(entry.id) ? (
            <li key={entry.id} className="py-3">
              <EntryForm
                kind={kind}
                initial={entry.data}
                submitLabel="Save"
                onSubmit={(data) =>
                  mutations.update.mutateAsync({ id: entry.id, data }).then(close)
                }
                onCancel={close}
              />
            </li>
          ) : (
            <EntryRow
              key={entry.id}
              entry={entry}
              isFirst={index === 0}
              isLast={index === entries.length - 1}
              onEdit={() => {
                setEditing({ mode: 'edit', id: entry.id });
              }}
              onMove={(offset) => {
                move(index, offset);
              }}
              onDelete={() => {
                mutations.remove.mutate(entry.id);
              }}
            />
          ),
        )}
      </ul>
      {isAdding && (
        <EntryForm
          kind={kind}
          initial={emptyProfileEntryData(kind)}
          submitLabel={`Add ${singular}`}
          onSubmit={(data) =>
            mutations.add.mutateAsync({ kind, data } as NewProfileEntry).then(close)
          }
          onCancel={close}
        />
      )}
    </Card>
  );
}
