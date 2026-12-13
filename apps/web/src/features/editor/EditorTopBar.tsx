import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';

import { PageTitle, Tag } from '../../shared/ui/index.ts';
import { DuplicateButton } from './DuplicateButton.tsx';
import { ExportButton } from './export/ExportButton.tsx';
import { SaveStatusIndicator } from './save/SaveStatusIndicator.tsx';
import type { Autosave } from './save/use-autosave.ts';
import { useEditor } from './state/editor-context.ts';
import { UndoRedoButtons } from './UndoRedoButtons.tsx';
import { FindingsButton } from './validation/FindingsButton.tsx';

export interface EditorTopBarProps {
  autosave: Autosave;
  onShowFindings: () => void;
}

/** Back to the dashboard, the title, the application and the editor actions. */
export function EditorTopBar({ autosave, onShowFindings }: EditorTopBarProps) {
  const { title, document } = useEditor();
  const { company, role } = document.application;
  const application = [company, role].filter(Boolean).join(' · ');

  return (
    <header className="flex h-14 items-center gap-4 border-b border-rule bg-paper px-4">
      <Link
        to="/documents"
        aria-label="Back to your CVs"
        title="Back to your CVs"
        className="rounded-control p-2 text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink"
      >
        <ArrowLeft size={18} strokeWidth={1.5} aria-hidden />
      </Link>
      <PageTitle title={title} />
      <h1 className="truncate font-serif text-xl">{title}</h1>
      {application && <Tag label={application} swatchKey={company || role} />}
      <div className="ml-auto flex items-center gap-4">
        <UndoRedoButtons />
        <SaveStatusIndicator {...autosave} />
        <FindingsButton onClick={onShowFindings} />
        <DuplicateButton saveStatus={autosave.status} />
        <ExportButton onShowFindings={onShowFindings} />
      </div>
    </header>
  );
}
