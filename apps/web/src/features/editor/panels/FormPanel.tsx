import { assertNever, type DocumentContent } from '@resume-builder/core';

import { useEditor } from '../state/editor-context.ts';
import { ApplicationPanel } from './ApplicationPanel.tsx';
import { DesignPanel } from './design/DesignPanel.tsx';
import { PersonalPanel } from './PersonalPanel.tsx';
import { SectionPanel } from './SectionPanel.tsx';
import type { EditorSelection } from './selection.ts';

/** The fields of whatever is selected in the rail. */
export function FormPanel({ selection }: { selection: EditorSelection }) {
  const { document } = useEditor();
  return (
    <section aria-label="Edit" className="overflow-y-auto border-r border-rule p-6">
      {panelFor(selection, document)}
    </section>
  );
}

function panelFor(selection: EditorSelection, document: DocumentContent) {
  switch (selection.kind) {
    case 'application':
      return <ApplicationPanel />;
    case 'personal':
      return <PersonalPanel />;
    case 'design':
      return <DesignPanel />;
    case 'section': {
      const section = document.sections.find((candidate) => candidate.id === selection.sectionId);
      return section && <SectionPanel key={section.id} section={section} />;
    }
    default:
      return assertNever(selection);
  }
}
