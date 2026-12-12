import type { FieldPath } from '@resume-builder/core';

import { DraftTextInput, type DraftTextInputProps } from './DraftTextInput.tsx';
import { useCommandField } from './use-command-field.ts';

export interface CommandTextFieldProps extends Omit<DraftTextInputProps, 'field'> {
  path: FieldPath;
}

/** A text input for one document field; its edits become undoable commands. */
export function CommandTextField({ path, ...props }: CommandTextFieldProps) {
  return <DraftTextInput field={useCommandField(path)} {...props} />;
}
