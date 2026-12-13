import {
  fieldKey,
  preselectedFields,
  type FieldChange,
  type ProfileUpdates,
} from '@resume-builder/core';
import { useState } from 'react';

import { Button, Dialog } from '../../../shared/ui/index.ts';
import { useEditor } from '../state/editor-context.ts';
import { partName } from './update-labels.ts';
import { UpdateGroup } from './UpdateGroup.tsx';
import { useApplyProfileUpdates } from './use-profile-updates.ts';

export interface ProfileUpdatesDialogProps {
  updates: ProfileUpdates;
  onClose: () => void;
}

/**
 * Lists the profile's changes field by field. Fields not edited in this CV start
 * selected; applying takes the selected ones, and skipping takes none. Either
 * way the same updates aren't offered again.
 */
export function ProfileUpdatesDialog({ updates, onClose }: ProfileUpdatesDialogProps) {
  const apply = useApplyProfileUpdates();
  const [selected, setSelected] = useState(
    () => new Set(updates.pending.flatMap(preselectedFields).map(({ path }) => fieldKey(path))),
  );
  const [status, setStatus] = useState<'idle' | 'applying' | 'failed'>('idle');

  const toggle = ({ path }: FieldChange, isSelected: boolean) => {
    setSelected((current) => {
      const next = new Set(current);
      if (isSelected) {
        next.add(fieldKey(path));
      } else {
        next.delete(fieldKey(path));
      }
      return next;
    });
  };
  const applyFields = async (keys: ReadonlySet<string>) => {
    const paths = updates.pending
      .flatMap(({ fields }) => fields)
      .filter(({ path }) => keys.has(fieldKey(path)))
      .map(({ path }) => path);
    setStatus('applying');
    try {
      await apply(updates.pending, paths);
      onClose();
    } catch {
      setStatus('failed');
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title="Updates from your profile"
      description="Pick the changes to bring into this CV. Fields you edited here start unselected."
      footer={
        <>
          {status === 'failed' && (
            <p role="alert" className="mr-auto text-sm text-danger">
              Couldn't save a backup version first, so nothing changed. Try again.
            </p>
          )}
          <Button disabled={status === 'applying'} onClick={() => void applyFields(new Set())}>
            Skip these updates
          </Button>
          <Button
            variant="primary"
            disabled={status === 'applying' || selected.size === 0}
            onClick={() => void applyFields(selected)}
          >
            {applyLabel(selected.size)}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        {updates.pending.map((update) => (
          <UpdateGroup
            key={JSON.stringify(update.target)}
            update={update}
            selected={selected}
            onToggle={toggle}
          />
        ))}
        <OrphanedEntries updates={updates} />
      </div>
    </Dialog>
  );
}

function applyLabel(count: number): string {
  return count === 1 ? 'Apply 1 change' : `Apply ${String(count)} changes`;
}

/** Entries whose profile entry was deleted: named, so the user knows they stay. */
function OrphanedEntries({ updates }: { updates: ProfileUpdates }) {
  const { document } = useEditor();
  if (updates.orphaned.length === 0) {
    return null;
  }
  return (
    <section className="flex flex-col gap-2 text-sm">
      <h3 className="font-medium">No longer in your profile</h3>
      <p className="text-ink-muted">
        These were deleted from your profile. They stay in this CV as they are.
      </p>
      <ul className="list-disc pl-5">
        {updates.orphaned.map((location) => {
          const { title, section } = partName(document, { scope: 'entry', ...location });
          return (
            <li key={location.entryId}>
              {title} <span className="text-ink-muted">· {section}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
