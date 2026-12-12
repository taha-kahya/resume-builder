import { TextArea, TextField } from '../../../shared/ui/index.ts';
import type { CommandField } from './use-draft-command.ts';

export interface DraftTextInputProps {
  field: CommandField;
  label: string;
  description?: string;
  type?: 'text' | 'email' | 'tel' | 'url';
  placeholder?: string;
  /** A multi-line text area instead of a single line. */
  multiline?: boolean;
}

/** A text input or text area showing a command-bound value and its draft error. */
export function DraftTextInput({
  field,
  label,
  description,
  type = 'text',
  placeholder,
  multiline = false,
}: DraftTextInputProps) {
  const props = {
    label,
    description,
    placeholder,
    error: field.error,
    value: field.value as string,
    onChange: (event: { target: { value: string } }) => {
      field.onChange(event.target.value);
    },
  };
  return multiline ? <TextArea rows={6} {...props} /> : <TextField type={type} {...props} />;
}
