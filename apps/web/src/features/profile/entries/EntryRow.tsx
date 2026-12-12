import type { ProfileEntry } from '@resume-builder/core';
import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { IconButton, InlineConfirm } from '../../../shared/ui/index.ts';
import { specOf } from './entry-kinds.ts';

export interface EntryRowProps {
  entry: ProfileEntry;
  isFirst: boolean;
  isLast: boolean;
  onEdit: () => void;
  onMove: (offset: -1 | 1) => void;
  onDelete: () => void;
}

const ICON = { size: 16, strokeWidth: 1.5, 'aria-hidden': true } as const;

/** One entry in the profile: its summary and actions. Delete asks for confirmation inline. */
export function EntryRow({ entry, isFirst, isLast, onEdit, onMove, onDelete }: EntryRowProps) {
  const [confirming, setConfirming] = useState(false);
  const { title, details } = specOf(entry.kind).summarize(entry.data);

  return (
    <li className="flex items-center gap-4 border-b border-rule py-3 last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{title}</p>
        {details && <p className="truncate text-ink-muted">{details}</p>}
      </div>
      {confirming ? (
        <InlineConfirm
          prompt="Delete this entry?"
          onConfirm={onDelete}
          onCancel={() => {
            setConfirming(false);
          }}
        />
      ) : (
        <div className="flex items-center gap-1">
          <IconButton
            label={`Move ${title} up`}
            disabled={isFirst}
            onClick={() => {
              onMove(-1);
            }}
          >
            <ArrowUp {...ICON} />
          </IconButton>
          <IconButton
            label={`Move ${title} down`}
            disabled={isLast}
            onClick={() => {
              onMove(1);
            }}
          >
            <ArrowDown {...ICON} />
          </IconButton>
          <IconButton label={`Edit ${title}`} onClick={onEdit}>
            <Pencil {...ICON} />
          </IconButton>
          <IconButton
            label={`Delete ${title}`}
            onClick={() => {
              setConfirming(true);
            }}
          >
            <Trash2 {...ICON} />
          </IconButton>
        </div>
      )}
    </li>
  );
}
