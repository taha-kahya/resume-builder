import { ENTRY_KIND_OF_SECTION, type DocumentEntry, type EntrySection } from '@resume-builder/core';
import { ChevronRight, Trash2 } from 'lucide-react';

import { FieldWidget, specOf, type FieldSpec } from '../../profile/index.ts';
import { Button } from '../../../shared/ui/index.ts';
import { useCommandField } from '../fields/use-command-field.ts';
import { FieldAnchor } from '../validation/FieldAnchor.tsx';

export interface EntryEditorProps {
  section: EntrySection;
  entry: DocumentEntry;
  onRemove: () => void;
}

/** One entry of a section: collapsed to its summary, expanded to its fields. */
export function EntryEditor({ section, entry, onRemove }: EntryEditorProps) {
  const spec = specOf(ENTRY_KIND_OF_SECTION[section.kind]);
  const { title, details } = spec.summarize(entry.data);

  return (
    <details className="group rounded-card border border-rule bg-paper">
      <summary className="flex cursor-pointer list-none items-center gap-2 p-3">
        <ChevronRight
          size={16}
          strokeWidth={1.5}
          aria-hidden
          className="shrink-0 transition-transform group-open:rotate-90"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{title}</span>
          {details && <span className="block truncate text-xs text-ink-muted">{details}</span>}
        </span>
      </summary>
      <div className="flex flex-col gap-4 border-t border-rule p-4">
        {spec.fields.map((field) => (
          <EntryField key={field.name} field={field} section={section} entry={entry} />
        ))}
        {/* No confirmation needed: removing is undoable. */}
        <Button variant="ghost" className="self-start text-danger" onClick={onRemove}>
          <Trash2 size={16} strokeWidth={1.5} aria-hidden />
          Remove {title}
        </Button>
      </div>
    </details>
  );
}

interface EntryFieldProps {
  field: FieldSpec<Record<string, unknown>>;
  section: EntrySection;
  entry: DocumentEntry;
}

function EntryField({ field, section, entry }: EntryFieldProps) {
  const path = {
    scope: 'entry',
    sectionId: section.id,
    entryId: entry.id,
    field: field.name,
  } as const;
  const { value, error, onChange } = useCommandField(path);
  return (
    <FieldAnchor path={path}>
      <FieldWidget spec={field} value={value} onChange={onChange} error={error} />
    </FieldAnchor>
  );
}
