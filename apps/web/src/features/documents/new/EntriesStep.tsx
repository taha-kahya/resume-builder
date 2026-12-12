import type { ProfileEntry } from '@resume-builder/core';
import { Controller, useFormContext } from 'react-hook-form';
import { Link } from 'react-router';

import { ENTRY_KIND_ORDER, ENTRY_KINDS, specOf } from '../../profile/index.ts';
import { Button } from '../../../shared/ui/index.ts';
import type { WizardValues } from './wizard-form.ts';

export interface EntriesStepProps {
  entries: readonly ProfileEntry[];
}

/** Which profile entries to copy into the CV, grouped by kind. All are selected at first. */
export function EntriesStep({ entries }: EntriesStepProps) {
  const { control } = useFormContext<WizardValues>();

  if (entries.length === 0) {
    return (
      <p className="text-ink-muted">
        Your profile has no entries yet. Create the CV empty and fill it in, or{' '}
        <Link to="/profile" className="font-medium text-accent hover:underline">
          add entries to your profile
        </Link>{' '}
        first.
      </p>
    );
  }

  return (
    <Controller
      name="profileEntryIds"
      control={control}
      render={({ field: { value, onChange } }) => (
        <div className="flex flex-col gap-6">
          {ENTRY_KIND_ORDER.map((kind) => {
            const ofKind = entries
              .filter((entry) => entry.kind === kind)
              .sort((a, b) => a.position - b.position);
            return ofKind.length === 0 ? null : (
              <EntryGroup
                key={kind}
                title={ENTRY_KINDS[kind].title}
                entries={ofKind}
                selected={value}
                onChange={onChange}
              />
            );
          })}
        </div>
      )}
    />
  );
}

interface EntryGroupProps {
  title: string;
  entries: readonly ProfileEntry[];
  selected: readonly string[];
  onChange: (selected: string[]) => void;
}

function EntryGroup({ title, entries, selected, onChange }: EntryGroupProps) {
  const ids: string[] = entries.map((entry) => entry.id);
  const allSelected = ids.every((id) => selected.includes(id));
  const toggle = (id: string, checked: boolean) => {
    onChange(checked ? [...selected, id] : selected.filter((other) => other !== id));
  };
  const toggleAll = () => {
    const others = selected.filter((id) => !ids.includes(id));
    onChange(allSelected ? others : [...others, ...ids]);
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <legend className="font-serif text-xl">{title}</legend>
        <Button variant="ghost" onClick={toggleAll}>
          {allSelected
            ? `Deselect all ${title.toLowerCase()}`
            : `Select all ${title.toLowerCase()}`}
        </Button>
      </div>
      {entries.map((entry) => {
        const summary = specOf(entry.kind).summarize(entry.data);
        return (
          <label
            key={entry.id}
            className="flex cursor-pointer items-start gap-3 rounded-control px-2 py-1.5 hover:bg-ink/5"
          >
            <input
              type="checkbox"
              className="mt-1 size-4 accent-accent"
              checked={selected.includes(entry.id)}
              onChange={(event) => {
                toggle(entry.id, event.target.checked);
              }}
            />
            <span className="flex min-w-0 flex-col">
              <span className="font-medium">{summary.title}</span>
              {summary.details && (
                <span className="truncate text-ink-muted">{summary.details}</span>
              )}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
