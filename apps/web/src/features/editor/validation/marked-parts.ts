import type { Finding, SectionId } from '@resume-builder/core';

/** Which rail items have findings: the personal details, and which sections. */
export interface MarkedParts {
  readonly personal: boolean;
  readonly sections: ReadonlySet<SectionId>;
}

export function markedParts(findings: readonly Finding[]): MarkedParts {
  const paths = findings.flatMap((finding) => (finding.path === null ? [] : [finding.path]));
  return {
    personal: paths.some((path) => path.scope === 'personal'),
    sections: new Set(paths.flatMap((path) => (path.scope === 'personal' ? [] : [path.sectionId]))),
  };
}
