import { ENTRY_KINDS } from '../entries/entry-kinds.ts';
import { PERSONAL_FIELD_LABELS } from '../personal-labels.ts';
import { isEmptyImport, type ImportPreview } from './import-preview.ts';

export interface ImportPreviewSummaryProps {
  preview: ImportPreview;
}

/** What the chosen file would add, or why it can't be imported. */
export function ImportPreviewSummary({ preview }: ImportPreviewSummaryProps) {
  switch (preview.status) {
    case 'not-json':
      return <p role="alert">This file isn't valid JSON, so it can't be a JSON Resume file.</p>;
    case 'invalid':
      return (
        <div role="alert" className="flex flex-col gap-2">
          <p>This file can't be imported. Nothing was added. Fix these and try again:</p>
          <ul className="flex flex-col gap-1 text-sm">
            {preview.problems.map(({ path, message }) => (
              <li key={`${path} ${message}`}>
                <code className="font-mono text-xs">{path}</code> {message}
              </li>
            ))}
          </ul>
        </div>
      );
    case 'ready':
      return isEmptyImport(preview) ? (
        <p role="status">This file has nothing your profile doesn't already have.</p>
      ) : (
        <ReadySummary preview={preview} />
      );
  }
}

function ReadySummary({ preview }: { preview: Extract<ImportPreview, { status: 'ready' }> }) {
  const { entryCounts, filledFields, addedLinks, skipped } = preview;
  return (
    <div role="status" className="flex flex-col gap-3">
      <p>Importing adds to your profile. Nothing you have is changed.</p>
      <ul className="list-disc pl-5">
        {entryCounts.map(({ kind, count }) => (
          <li key={kind}>
            {ENTRY_KINDS[kind].title}: {count} {count === 1 ? 'entry' : 'entries'}
          </li>
        ))}
        {filledFields.length > 0 && (
          <li>
            Personal details filled in:{' '}
            {filledFields.map((field) => PERSONAL_FIELD_LABELS[field]).join(', ')}
          </li>
        )}
        {addedLinks > 0 && <li>Links: {addedLinks} added</li>}
      </ul>
      {skipped.length > 0 && (
        <p className="text-sm text-ink-muted">
          Not imported, since a profile has no place for them:{' '}
          {skipped.map((part, index) => (
            <span key={part}>
              {index > 0 && ', '}
              <code className="font-mono text-xs">{part}</code>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
