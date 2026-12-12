import { validateDocument } from '@resume-builder/core';
import { useMemo, type ReactNode } from 'react';

import { useEditor } from '../state/editor-context.ts';
import { FindingsContext } from './findings-context.ts';

/** Validates the document once per change, for every component that shows findings. */
export function FindingsProvider({ children }: { children: ReactNode }) {
  const { document } = useEditor();
  const findings = useMemo(() => validateDocument(document, new Date()), [document]);
  return <FindingsContext value={findings}>{children}</FindingsContext>;
}
