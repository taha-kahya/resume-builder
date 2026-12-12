import { Redo2, Undo2 } from 'lucide-react';

import { useHotkeys } from '../../shared/hooks/use-hotkeys.ts';
import { formatShortcut } from '../../shared/lib/platform.ts';
import { IconButton } from '../../shared/ui/index.ts';
import { useEditor } from './state/editor-context.ts';

const UNDO_SHORTCUT = 'mod+z';
const REDO_SHORTCUTS = ['mod+shift+z', 'mod+y'] as const;

/** Undo and redo, as buttons naming the edit and as keyboard shortcuts. */
export function UndoRedoButtons() {
  const { canUndo, canRedo, undoLabel, redoLabel, undo, redo } = useEditor();
  useHotkeys({
    [UNDO_SHORTCUT]: undo,
    ...Object.fromEntries(REDO_SHORTCUTS.map((shortcut) => [shortcut, redo])),
  });

  return (
    <div className="flex items-center">
      <IconButton
        label={describe('Undo', undoLabel, UNDO_SHORTCUT)}
        disabled={!canUndo}
        onClick={undo}
      >
        <Undo2 size={18} strokeWidth={1.5} aria-hidden />
      </IconButton>
      <IconButton
        label={describe('Redo', redoLabel, REDO_SHORTCUTS[0])}
        disabled={!canRedo}
        onClick={redo}
      >
        <Redo2 size={18} strokeWidth={1.5} aria-hidden />
      </IconButton>
    </div>
  );
}

/** "Undo Edit position (⌘Z)", or just "Undo" when there is nothing to undo. */
function describe(action: string, label: string | undefined, shortcut: string): string {
  return label === undefined ? action : `${action} ${label} (${formatShortcut(shortcut)})`;
}
