import { useId, type ReactNode } from 'react';

import { cx } from './cx.ts';

export interface Choice<T extends string> {
  value: T;
  label: string;
  /** Shown under the label, smaller. */
  hint?: string;
  /** Extra classes for the label, e.g. to show a font in itself. */
  labelClassName?: string;
}

export interface ChoiceGroupProps<T extends string> {
  legend: string;
  choices: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Rendered after the choices, inside the group. */
  children?: ReactNode;
}

/** Radio buttons drawn as a row of cards: one choice out of a few. */
export function ChoiceGroup<T extends string>({
  legend,
  choices,
  value,
  onChange,
  children,
}: ChoiceGroupProps<T>) {
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 font-medium">{legend}</legend>
      <div className="flex gap-2">
        {choices.map((choice) => (
          <label
            key={choice.value}
            className="flex flex-1 cursor-pointer flex-col rounded-control border border-rule bg-paper px-3 py-2 transition-colors has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              checked={choice.value === value}
              onChange={() => {
                onChange(choice.value);
              }}
              className="sr-only"
            />
            <span className={cx('font-medium', choice.labelClassName)}>{choice.label}</span>
            {choice.hint !== undefined && (
              <span className="text-xs text-ink-muted">{choice.hint}</span>
            )}
          </label>
        ))}
      </div>
      {children}
    </fieldset>
  );
}
