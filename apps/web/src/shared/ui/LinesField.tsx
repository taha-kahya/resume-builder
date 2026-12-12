import { TextArea } from './TextArea.tsx';
import { useListText } from './use-list-text.ts';

export interface LinesFieldProps {
  label: string;
  value: readonly string[];
  onChange: (items: string[]) => void;
  error?: string | undefined;
}

const LINES = { join: '\n', split: '\n' };

/** A list of sentences, such as highlights, written one per line. */
export function LinesField({ label, value, onChange, error }: LinesFieldProps) {
  const { text, setText } = useListText(value, onChange, LINES);
  return (
    <TextArea
      label={label}
      description="One per line."
      error={error}
      value={text}
      onChange={(event) => {
        setText(event.target.value);
      }}
    />
  );
}
