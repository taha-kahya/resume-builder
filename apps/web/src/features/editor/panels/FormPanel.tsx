import { useEditor } from '../state/editor-context.ts';
import { ApplicationPanel } from './ApplicationPanel.tsx';
import { PersonalPanel } from './PersonalPanel.tsx';
import { SectionPanel } from './SectionPanel.tsx';
import type { EditorSelection } from './selection.ts';

/** The fields of whatever is selected in the rail. */
export function FormPanel({ selection }: { selection: EditorSelection }) {
  const { document } = useEditor();
  const section =
    selection.kind === 'section'
      ? document.sections.find((candidate) => candidate.id === selection.sectionId)
      : undefined;

  return (
    <section aria-label="Edit" className="overflow-y-auto border-r border-rule p-6">
      {section && <SectionPanel key={section.id} section={section} />}
      {selection.kind === 'application' && <ApplicationPanel />}
      {selection.kind === 'personal' && <PersonalPanel />}
    </section>
  );
}
