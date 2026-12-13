import type { DocumentSummary } from '@resume-builder/core';
import { Copy, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { formatRelativeTime } from '../../shared/lib/format-relative-time.ts';
import { IconButton, InlineConfirm, Tag } from '../../shared/ui/index.ts';
import { DocumentThumbnail } from './DocumentThumbnail.tsx';

export interface DocumentCardProps {
  document: DocumentSummary;
  onDuplicate: () => void;
  /** A copy is being made, of this CV or another. */
  duplicating: boolean;
  onDelete: () => void;
}

/** One CV on the dashboard. Its actions show on hover or keyboard focus. */
export function DocumentCard({ document, onDuplicate, duplicating, onDelete }: DocumentCardProps) {
  const [confirming, setConfirming] = useState(false);
  const { title, application, layout, updatedAt } = document;

  return (
    <li className="group flex flex-col gap-3">
      <div className="relative">
        {/* The title link is the accessible one; the thumbnail repeats it for the mouse. */}
        <Link
          to={`/documents/${document.id}`}
          tabIndex={-1}
          aria-hidden
          className="block transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none"
        >
          <DocumentThumbnail title={title} layout={layout} />
        </Link>
        {!confirming && (
          // On the sheet's corner, so they don't take room from the title.
          <div className="absolute right-2 bottom-2 flex rounded-control bg-paper/90 opacity-0 shadow-float transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
            <IconButton label={`Duplicate ${title}`} disabled={duplicating} onClick={onDuplicate}>
              <Copy size={16} strokeWidth={1.5} aria-hidden />
            </IconButton>
            <IconButton
              label={`Delete ${title}`}
              onClick={() => {
                setConfirming(true);
              }}
            >
              <Trash2 size={16} strokeWidth={1.5} aria-hidden />
            </IconButton>
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="truncate font-medium">
          <Link to={`/documents/${document.id}`} className="hover:underline">
            {title}
          </Link>
        </h2>
        <ApplicationTag {...application} />
        <p className="text-xs text-ink-muted">Edited {formatRelativeTime(updatedAt)}</p>
      </div>
      {confirming && (
        <InlineConfirm
          prompt="Delete this CV?"
          onConfirm={onDelete}
          onCancel={() => {
            setConfirming(false);
          }}
        />
      )}
    </li>
  );
}

/** "Spotify · Backend Intern", colored by company; nothing if no application is set. */
function ApplicationTag({ company, role }: DocumentSummary['application']) {
  const label = [company, role].filter(Boolean).join(' · ');
  return label ? <Tag label={label} swatchKey={company || role} /> : null;
}
