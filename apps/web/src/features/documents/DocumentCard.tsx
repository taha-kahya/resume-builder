import type { DocumentSummary } from '@resume-builder/core';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { formatRelativeTime } from '../../shared/lib/format-relative-time.ts';
import { IconButton, InlineConfirm, Tag } from '../../shared/ui/index.ts';
import { DocumentThumbnail } from './DocumentThumbnail.tsx';

export interface DocumentCardProps {
  document: DocumentSummary;
  onDelete: () => void;
}

/** One CV on the dashboard. Actions show on hover or keyboard focus. */
export function DocumentCard({ document, onDelete }: DocumentCardProps) {
  const [confirming, setConfirming] = useState(false);
  const { title, application, layout, updatedAt } = document;

  return (
    <li className="group flex flex-col gap-3">
      {/* The title link is the accessible one; the thumbnail repeats it for the mouse. */}
      <Link
        to={`/documents/${document.id}`}
        tabIndex={-1}
        aria-hidden
        className="transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none"
      >
        <DocumentThumbnail title={title} layout={layout} />
      </Link>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="truncate font-medium">
            <Link to={`/documents/${document.id}`} className="hover:underline">
              {title}
            </Link>
          </h2>
          <ApplicationTag {...application} />
          <p className="text-xs text-ink-muted">Edited {formatRelativeTime(updatedAt)}</p>
        </div>
        {!confirming && (
          <IconButton
            label={`Delete ${title}`}
            className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
            onClick={() => {
              setConfirming(true);
            }}
          >
            <Trash2 size={16} strokeWidth={1.5} aria-hidden />
          </IconButton>
        )}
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
