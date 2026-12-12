import { TextField } from './TextField.tsx';
import { useListText } from './use-list-text.ts';

export interface TagsFieldProps {
  label: string;
  value: readonly string[];
  onChange: (items: string[]) => void;
  placeholder?: string | undefined;
  error?: string | undefined;
}

const COMMAS = { join: ', ', split: ',' };

/** Short labels, such as skills, written comma-separated. */
export function TagsField({ label, value, onChange, placeholder, error }: TagsFieldProps) {
  const { text, setText } = useListText(value, onChange, COMMAS);
  return (
    <TextField
      label={label}
      description="Separate with commas."
      placeholder={placeholder}
      error={error}
      value={text}
      onChange={(event) => {
        setText(event.target.value);
      }}
    />
  );
}
