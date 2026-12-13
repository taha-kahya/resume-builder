import { MAX_SHORT_TEXT } from '@resume-builder/core';
import { useState, type SubmitEvent } from 'react';

import { Button, TextField } from '../../../shared/ui/index.ts';
import { useSaveRevision } from './use-revisions.ts';

/** Saves the CV as it is now, with an optional name. */
export function SaveVersionForm() {
  const [label, setLabel] = useState('');
  const save = useSaveRevision();

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate(
      { kind: 'MANUAL', label: label.trim() || null },
      {
        onSuccess: () => {
          setLabel('');
        },
      },
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <TextField
        label="Version name"
        description="Optional, e.g. the application you sent it with."
        placeholder="Sent to Spotify"
        maxLength={MAX_SHORT_TEXT}
        value={label}
        onChange={(event) => {
          setLabel(event.target.value);
        }}
      />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save version'}
        </Button>
        {save.isError && (
          <span role="alert" className="text-xs text-danger">
            Couldn't save the version. Try again.
          </span>
        )}
      </div>
    </form>
  );
}
