import type { Finding } from '@resume-builder/core';
import { createContext, useContext } from 'react';

/** The open document's validation findings, in chain order. */
export const FindingsContext = createContext<readonly Finding[] | null>(null);

export function useFindings(): readonly Finding[] {
  const findings = useContext(FindingsContext);
  if (findings === null) {
    throw new Error('useFindings must be used inside <FindingsProvider>');
  }
  return findings;
}
