import { useState } from 'react';

export interface ListFormat {
  /** How items are written in the text, e.g. "\n" or ", ". */
  join: string;
  /** How the text is split back into items, e.g. "\n" or ",". */
  split: string;
}

/**
 * Edits a list of strings as plain text, e.g. one item per line. Keeps the raw
 * text while the user types (so a trailing newline isn't swallowed) and reports
 * the trimmed, non-empty items.
 */
export function useListText(
  items: readonly string[],
  onChange: (items: string[]) => void,
  format: ListFormat,
) {
  const parse = (text: string) =>
    text
      .split(format.split)
      .map((item) => item.trim())
      .filter((item) => item !== '');
  const [text, setText] = useState(() => items.join(format.join));

  // The list was replaced from outside (e.g. the form was reset): show it.
  if (parse(text).join('\u0000') !== items.join('\u0000')) {
    setText(items.join(format.join));
  }

  return {
    text,
    setText: (next: string) => {
      setText(next);
      onChange(parse(next));
    },
  };
}
