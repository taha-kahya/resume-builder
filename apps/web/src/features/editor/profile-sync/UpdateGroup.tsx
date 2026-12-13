import { fieldKey, type FieldChange, type PendingUpdate } from '@resume-builder/core';

import { cx } from '../../../shared/ui/index.ts';
import { useEditor } from '../state/editor-context.ts';
import { fieldLabel, partName, valueLines } from './update-labels.ts';

export interface UpdateGroupProps {
  update: PendingUpdate;
  /** fieldKey of every selected field. */
  selected: ReadonlySet<string>;
  onToggle: (change: FieldChange, selected: boolean) => void;
}

/**
 * The changed fields of one part of the CV, before and after, like tracked
 * changes: for a selected field, the lines it loses are struck out and the
 * lines it gains are underlined.
 */
export function UpdateGroup({ update, selected, onToggle }: UpdateGroupProps) {
  const { document } = useEditor();
  const { title, section } = partName(document, update.target);
  return (
    <table className="w-full table-fixed border-collapse text-sm">
      <caption className="pb-2 text-left">
        <span className="font-medium">{title}</span>
        {section && <span className="text-ink-muted"> · {section}</span>}
      </caption>
      <thead className="text-xs text-ink-muted">
        <tr className="border-b border-rule text-left">
          <th className="w-14 py-1 font-normal">Apply</th>
          <th className="w-32 py-1 font-normal">Field</th>
          <th className="py-1 font-normal">In this CV</th>
          <th className="py-1 font-normal">In your profile</th>
        </tr>
      </thead>
      <tbody>
        {update.fields.map((change) => {
          const key = fieldKey(change.path);
          const label = fieldLabel(document, change.path);
          const isSelected = selected.has(key);
          return (
            <tr key={key} className="border-b border-rule align-top last:border-b-0">
              <td className="py-2">
                <input
                  type="checkbox"
                  aria-label={`Apply ${label} from your profile`}
                  checked={isSelected}
                  onChange={(event) => {
                    onToggle(change, event.target.checked);
                  }}
                  className="size-4 accent-accent"
                />
              </td>
              <td className="py-2 pr-3">
                <span className="block font-medium">{label}</span>
                {change.overridden && (
                  <span className="text-xs text-mark-ink">Edited in this CV</span>
                )}
              </td>
              <td className="py-2 pr-3">
                <Lines
                  lines={valueLines(change.current)}
                  others={valueLines(change.incoming)}
                  mark={isSelected ? REMOVED : undefined}
                />
              </td>
              <td className={cx('py-2', !isSelected && 'text-ink-muted')}>
                <Lines
                  lines={valueLines(change.incoming)}
                  others={valueLines(change.current)}
                  mark={isSelected ? INSERTED : undefined}
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** How a changed line is marked: seen as track changes, and read out by screen readers. */
interface ChangeMark {
  className: string;
  spoken: string;
}

const REMOVED: ChangeMark = {
  className: 'text-ink-muted line-through decoration-danger',
  spoken: 'Removed: ',
};
const INSERTED: ChangeMark = {
  className: 'underline decoration-success underline-offset-2',
  spoken: 'Added: ',
};

interface LinesProps {
  lines: readonly string[];
  /** The lines on the other side: a line that is there too is unchanged. */
  others: readonly string[];
  /** How changed lines are marked; none while the change isn't selected. */
  mark: ChangeMark | undefined;
}

/** One side of a change, a line per list item, with the changed lines marked. */
function Lines({ lines, others, mark }: LinesProps) {
  if (lines.length === 0) {
    return <span className="text-ink-muted italic">Empty</span>;
  }
  return (
    <ul className="flex flex-col gap-1 break-words">
      {lines.map((line, index) => {
        const lineMark = others.includes(line) ? undefined : mark;
        return (
          // Lines may repeat, and never move, so their position is a stable key.
          <li key={index} className={lineMark?.className}>
            {lineMark && <span className="sr-only">{lineMark.spoken}</span>}
            {line}
          </li>
        );
      })}
    </ul>
  );
}
