import type { FieldPath } from '@resume-builder/core';
import { useState } from 'react';
import { flushSync } from 'react-dom';

import { EditorTopBar } from './EditorTopBar.tsx';
import { ConflictBanner } from './save/ConflictBanner.tsx';
import { useAutosave } from './save/use-autosave.ts';
import { FormPanel } from './panels/FormPanel.tsx';
import { SectionRail } from './panels/SectionRail.tsx';
import { PreviewPane } from './preview/PreviewPane.tsx';
import { PERSONAL, selectionOf, type EditorSelection } from './panels/selection.ts';
import { focusField } from './validation/field-anchor.ts';
import { FindingsProvider } from './validation/FindingsProvider.tsx';

/** Top bar, then the rail, the form panel and the desk with the live preview. */
export function EditorLayout() {
  const [selection, setSelection] = useState<EditorSelection>(PERSONAL);
  const autosave = useAutosave();
  const jumpTo = (path: FieldPath) => {
    // Render the field's panel now, so the field exists when it is focused.
    flushSync(() => {
      setSelection(selectionOf(path));
    });
    focusField(path);
  };

  return (
    <FindingsProvider>
      <div className="flex h-screen flex-col">
        <EditorTopBar
          autosave={autosave}
          onShowFindings={() => {
            setSelection({ kind: 'findings' });
          }}
        />
        {autosave.status === 'conflict' && <ConflictBanner />}
        <div className="grid min-h-0 flex-1 grid-cols-[15rem_minmax(22rem,30rem)_1fr]">
          <SectionRail selection={selection} onSelect={setSelection} />
          <FormPanel selection={selection} onJump={jumpTo} />
          <PreviewPane />
        </div>
      </div>
    </FindingsProvider>
  );
}
