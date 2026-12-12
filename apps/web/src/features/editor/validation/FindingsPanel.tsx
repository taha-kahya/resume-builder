import type { FieldPath, Finding } from '@resume-builder/core';
import { CircleAlert, TriangleAlert } from 'lucide-react';

import { cx } from '../../../shared/ui/index.ts';
import { countFindings, describeCounts } from './finding-counts.ts';
import { useFindings } from './findings-context.ts';

/** Every finding, in chain order; picking one jumps to its field. */
export function FindingsPanel({ onJump }: { onJump: (path: FieldPath) => void }) {
  const findings = useFindings();

  return (
    <div className="flex flex-col gap-5">
      <h2 className="font-serif text-2xl">Checks</h2>
      <p className="text-ink-muted">
        {findings.length === 0
          ? 'No problems found. Your CV is ready to send.'
          : `${describeCounts(countFindings(findings))}. Errors should be fixed before you send the CV.`}
      </p>
      <ul className="flex flex-col gap-2">
        {findings.map((finding, index) => (
          // Findings have no ids, and two can share a message; their order is stable.
          <li key={index}>
            <FindingItem finding={finding} onJump={onJump} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function FindingItem({ finding, onJump }: { finding: Finding; onJump: (path: FieldPath) => void }) {
  const { path, severity, message } = finding;
  const Icon = severity === 'error' ? CircleAlert : TriangleAlert;
  const content = (
    <>
      <Icon
        size={16}
        strokeWidth={1.5}
        aria-label={severity === 'error' ? 'Error' : 'Warning'}
        className={cx('mt-0.5 shrink-0', severity === 'error' ? 'text-danger' : 'text-mark')}
      />
      <span>{message}</span>
    </>
  );
  const classes =
    'flex w-full items-start gap-2 rounded-control border border-rule bg-paper p-3 text-left';

  return path === null ? (
    <p className={classes}>{content}</p>
  ) : (
    <button
      type="button"
      className={cx(classes, 'transition-colors hover:border-ink-muted')}
      onClick={() => {
        onJump(path);
      }}
    >
      {content}
    </button>
  );
}
