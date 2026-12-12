import type { ApplicationContext } from '@resume-builder/core';

import { DraftTextInput, type DraftTextInputProps } from './DraftTextInput.tsx';
import { useApplicationField } from './use-application-field.ts';

export interface ApplicationTextFieldProps extends Omit<DraftTextInputProps, 'field'> {
  name: keyof ApplicationContext;
}

/** A text input for the target company, role or notes; edits are undoable. */
export function ApplicationTextField({ name, ...props }: ApplicationTextFieldProps) {
  return <DraftTextInput field={useApplicationField(name)} {...props} />;
}
