import { fieldKey, isSameField, type FieldPath } from '@resume-builder/core';
import type { ReactNode } from 'react';

import { cx } from '../../../shared/ui/index.ts';
import { FIELD_ANCHOR_ATTRIBUTE } from './field-anchor.ts';
import { useFindings } from './findings-context.ts';

/**
 * Wraps a field's inputs: findings can jump to it, and a field with findings
 * gets a proofreader's mark in the margin.
 */
export function FieldAnchor({ path, children }: { path: FieldPath; children: ReactNode }) {
  const messages = useFindings()
    .filter((finding) => finding.path !== null && isSameField(finding.path, path))
    .map((finding) => finding.message);

  return (
    <div
      {...{ [FIELD_ANCHOR_ATTRIBUTE]: fieldKey(path) }}
      className={cx(messages.length > 0 && '-ml-3 border-l-2 border-mark pl-2.5')}
    >
      {children}
      {messages.length > 0 && <p className="sr-only">{messages.join(' ')}</p>}
    </div>
  );
}
