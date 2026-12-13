import type { RevisionSummary } from '@resume-builder/core';
import { useState } from 'react';

import { formatRelativeTime } from '../../../shared/lib/format-relative-time.ts';
import { Button, cx, InlineConfirm } from '../../../shared/ui/index.ts';
import { revisionName } from './revision-name.ts';
import { useRevisionPreview } from './revision-preview.ts';
import { useRevisionActions } from './use-revision-actions.ts';
import { useDeleteRevision } from './use-revisions.ts';

/** One saved version: preview it on the desk, restore it, or delete it. */
export function RevisionItem({ revision }: { revision: RevisionSummary }) {
  const { previewed } = useRevisionPreview();
  const actions = useRevisionActions();
  const remove = useDeleteRevision();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [failed, setFailed] = useState(false);
  const name = revisionName(revision);
  const isPreviewed = previewed?.revision.id === revision.id;

  const run = (action: () => Promise<void>) => {
    setFailed(false);
    action().catch(() => {
      setFailed(true);
    });
  };

  return (
    <article
      aria-label={name}
      className={cx(
        'flex flex-col gap-2 rounded-card border bg-paper p-3',
        isPreviewed ? 'border-accent' : 'border-rule',
      )}
    >
      <div>
        <h3 className="font-medium">{name}</h3>
        <p className="text-xs text-ink-muted">
          {revision.kind === 'AUTO' && revision.label !== null && 'Automatic · '}
          <time dateTime={revision.createdAt}>{formatRelativeTime(revision.createdAt)}</time>
        </p>
      </div>
      {confirmingDelete ? (
        <InlineConfirm
          prompt="Delete this version?"
          onConfirm={() => {
            remove.mutate(revision.id);
          }}
          onCancel={() => {
            setConfirmingDelete(false);
          }}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            aria-pressed={isPreviewed}
            onClick={() => {
              run(() => actions.togglePreview(revision));
            }}
          >
            {isPreviewed ? 'Hide preview' : 'Preview'}
          </Button>
          <Button
            onClick={() => {
              run(() => actions.restore(revision));
            }}
          >
            Restore
          </Button>
          <Button
            variant="ghost"
            className="text-danger"
            onClick={() => {
              setConfirmingDelete(true);
            }}
          >
            Delete
          </Button>
        </div>
      )}
      {(failed || remove.isError) && (
        <p role="alert" className="text-xs text-danger">
          Something went wrong. Try again.
        </p>
      )}
    </article>
  );
}
