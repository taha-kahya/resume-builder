import { RevisionItem } from './RevisionItem.tsx';
import { SaveVersionForm } from './SaveVersionForm.tsx';
import { useRevisions } from './use-revisions.ts';

/** Saved versions of the CV, newest first, and a form to save the current one. */
export function HistoryPanel() {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="font-serif text-2xl">History</h2>
      <SaveVersionForm />
      <RevisionList />
    </div>
  );
}

function RevisionList() {
  const revisions = useRevisions();

  if (revisions.isPending) {
    return <p className="text-ink-muted">Loading versions…</p>;
  }
  if (revisions.isError) {
    return (
      <p role="alert" className="text-danger">
        Couldn't load the versions.
      </p>
    );
  }
  if (revisions.data.length === 0) {
    return (
      <p className="text-ink-muted">
        No saved versions yet. Save one before you send the CV, to come back to it later.
      </p>
    );
  }
  return (
    <ul aria-label="Saved versions" className="flex flex-col gap-3">
      {revisions.data.map((revision) => (
        <li key={revision.id}>
          <RevisionItem revision={revision} />
        </li>
      ))}
    </ul>
  );
}
