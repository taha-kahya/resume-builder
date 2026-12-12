import type { FieldPath } from '@resume-builder/core';

import { TextArea, TextField } from '../../../shared/ui/index.ts';
import { useCommandField } from './use-command-field.ts';

export interface CommandTextFieldProps {
  path: FieldPath;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'url';
  placeholder?: string;
  /** A multi-line text area instead of a single line. */
  multiline?: boolean;
}

/** A text input whose edits become undoable commands. */
export function CommandTextField({
  path,
  label,
  type = 'text',
  placeholder,
  multiline = false,
}: CommandTextFieldProps) {
  const { value, error, onChange } = useCommandField(path);
  const common = {
    label,
    placeholder,
    error,
    value: value as string,
    onChange: (event: { target: { value: string } }) => {
      onChange(event.target.value);
    },
  };
  return multiline ? <TextArea rows={6} {...common} /> : <TextField type={type} {...common} />;
}
