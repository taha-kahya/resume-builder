import { useState } from 'react';

import { EditorTopBar } from './EditorTopBar.tsx';
import { ConflictBanner } from './save/ConflictBanner.tsx';
import { useAutosave } from './save/use-autosave.ts';
import { FormPanel } from './panels/FormPanel.tsx';
import { SectionRail } from './panels/SectionRail.tsx';
import { PreviewPane } from './preview/PreviewPane.tsx';
import { PERSONAL, type EditorSelection } from './panels/selection.ts';

/** Top bar, then the rail, the form panel and the desk with the live preview. */
export function EditorLayout() {
  const [selection, setSelection] = useState<EditorSelection>(PERSONAL);
  const autosave = useAutosave();

  return (
    <div className="flex h-screen flex-col">
      <EditorTopBar autosave={autosave} />
      {autosave.status === 'conflict' && <ConflictBanner />}
      <div className="grid min-h-0 flex-1 grid-cols-[15rem_minmax(22rem,30rem)_1fr]">
        <SectionRail selection={selection} onSelect={setSelection} />
        <FormPanel selection={selection} />
        <PreviewPane />
      </div>
    </div>
  );
}
