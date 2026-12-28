import type { FieldPath } from '@resume-builder/core';
import { useMemo, useState } from 'react';
import { flushSync } from 'react-dom';

import { MAIN_CONTENT_ID, SkipLink } from '../../shared/ui/index.ts';
import { EditorTopBar } from './EditorTopBar.tsx';
import { NarrowScreenNotice } from './NarrowScreenNotice.tsx';
import { RevisionPreviewContext, type PreviewedRevision } from './history/revision-preview.ts';
import { RevisionPreviewNotice } from './history/RevisionPreviewNotice.tsx';
import { ConflictBanner } from './save/ConflictBanner.tsx';
import { useAutosave } from './save/use-autosave.ts';
import { FormPanel } from './panels/FormPanel.tsx';
import { SectionRail } from './panels/SectionRail.tsx';
import { PreviewPane } from './preview/PreviewPane.tsx';
import { ProfileUpdatesNotice } from './profile-sync/ProfileUpdatesNotice.tsx';
import { useEditor } from './state/editor-context.ts';
import { PERSONAL, selectionOf, type EditorSelection } from './panels/selection.ts';
import { focusField } from './validation/field-anchor.ts';
import { FindingsProvider } from './validation/FindingsProvider.tsx';

/** Top bar, then the rail, the form panel and the desk with the live preview. */
export function EditorLayout() {
  const { document } = useEditor();
  const [selection, setSelection] = useState<EditorSelection>(PERSONAL);
  const [previewed, setPreviewed] = useState<PreviewedRevision | null>(null);
  const revisionPreview = useMemo(() => ({ previewed, setPreviewed }), [previewed]);
  const autosave = useAutosave();

  // A saved version is previewed only while the history panel is open.
  const select = (next: EditorSelection) => {
    setSelection(next);
    setPreviewed(null);
  };
  const jumpTo = (path: FieldPath) => {
    // Render the field's panel now, so the field exists when it is focused.
    flushSync(() => {
      select(selectionOf(path));
    });
    focusField(path);
  };

  return (
    <FindingsProvider>
      <RevisionPreviewContext value={revisionPreview}>
        {/* Hidden, not unmounted, on narrow screens, so resizing keeps the session. */}
        <div className="flex h-screen flex-col max-lg:hidden">
          <SkipLink />
          <EditorTopBar
            autosave={autosave}
            onShowFindings={() => {
              select({ kind: 'findings' });
            }}
          />
          {autosave.status === 'conflict' && <ConflictBanner />}
          {autosave.status === 'paused' && (
            <p role="alert" className="border-b border-mark/40 bg-mark/10 px-4 py-2 text-sm">
              We couldn’t save your changes. Keep this tab open. We’ll retry automatically within 30
              seconds.
            </p>
          )}
          <ProfileUpdatesNotice />
          <main
            id={MAIN_CONTENT_ID}
            tabIndex={-1}
            className="grid min-h-0 flex-1 grid-cols-[15rem_minmax(22rem,30rem)_1fr] outline-none"
          >
            <SectionRail selection={selection} onSelect={select} />
            <FormPanel selection={selection} onJump={jumpTo} />
            <PreviewPane
              content={previewed?.content ?? document}
              notice={
                previewed && (
                  <RevisionPreviewNotice
                    previewed={previewed}
                    onClose={() => {
                      setPreviewed(null);
                    }}
                  />
                )
              }
            />
          </main>
        </div>
        {/* After the editor, so the skip link stays the page's first link. */}
        <NarrowScreenNotice className="px-6 lg:hidden" />
      </RevisionPreviewContext>
    </FindingsProvider>
  );
}
