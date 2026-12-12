import { getField, UpdateFieldCommand, type FieldPath } from '@resume-builder/core';

import { useEditor } from '../state/editor-context.ts';
import { useDraftCommand, type CommandField } from './use-draft-command.ts';

/** Binds an input to one document field; edits become UpdateFieldCommands. */
export function useCommandField(path: FieldPath): CommandField {
  const { document } = useEditor();
  return useDraftCommand(getField(document, path), (value) =>
    UpdateFieldCommand.create(document, { path, value }),
  );
}
