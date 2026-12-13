import { assertNever, type DocumentContent, type FieldPath } from '@resume-builder/core';

import { HistoryPanel } from '../history/HistoryPanel.tsx';
import { useEditor } from '../state/editor-context.ts';
import { FindingsPanel } from '../validation/FindingsPanel.tsx';
import { ApplicationPanel } from './ApplicationPanel.tsx';
import { DesignPanel } from './design/DesignPanel.tsx';
import { PersonalPanel } from './PersonalPanel.tsx';
import { SectionPanel } from './SectionPanel.tsx';
import type { EditorSelection } from './selection.ts';

export interface FormPanelProps {
  selection: EditorSelection;
  /** Shows a field, from the findings panel. */
  onJump: (path: FieldPath) => void;
}

/** The fields of whatever is selected in the rail, or the findings. */
export function FormPanel({ selection, onJump }: FormPanelProps) {
  const { document } = useEditor();
  return (
    <section aria-label="Edit" className="overflow-y-auto border-r border-rule p-6">
      {panelFor(selection, document, onJump)}
    </section>
  );
}

function panelFor(
  selection: EditorSelection,
  document: DocumentContent,
  onJump: FormPanelProps['onJump'],
) {
  switch (selection.kind) {
    case 'application':
      return <ApplicationPanel />;
    case 'personal':
      return <PersonalPanel />;
    case 'design':
      return <DesignPanel />;
    case 'history':
      return <HistoryPanel />;
    case 'findings':
      return <FindingsPanel onJump={onJump} />;
    case 'section': {
      const section = document.sections.find((candidate) => candidate.id === selection.sectionId);
      return section && <SectionPanel key={section.id} section={section} />;
    }
    default:
      return assertNever(selection);
  }
}
