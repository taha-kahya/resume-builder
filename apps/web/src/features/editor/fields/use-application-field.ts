import { SetApplicationContextCommand, type ApplicationContext } from '@resume-builder/core';

import { useEditor } from '../state/editor-context.ts';
import { useDraftCommand, type CommandField } from './use-draft-command.ts';

/** Binds an input to the target company, role or notes. */
export function useApplicationField(field: keyof ApplicationContext): CommandField {
  const { document } = useEditor();
  return useDraftCommand(document.application[field], (value) =>
    SetApplicationContextCommand.create(document, { changes: { [field]: value } }),
  );
}
