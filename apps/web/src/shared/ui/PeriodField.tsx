import { PRESENT } from '@resume-builder/core';
import { useId } from 'react';

import { CONTROL_CLASSES } from './control-classes.ts';
import { cx } from './cx.ts';

/** A YYYY-MM date range as the form edits it; the schema validates and brands it on submit. */
export interface PeriodValue {
  start: string | null;
  end: string | null;
}

export interface PeriodFieldProps {
  label: string;
  value: PeriodValue;
  onChange: (value: PeriodValue) => void;
  error?: string | undefined;
}

/** Start and end month, with "Present" for something still ongoing. */
export function PeriodField({ label, value, onChange, error }: PeriodFieldProps) {
  const id = useId();
  const ongoing = value.end === PRESENT;
  const month = (input: string) => (input === '' ? null : input);

  return (
    <fieldset
      className="flex flex-col gap-1.5"
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend className="mb-1.5 font-medium">{label}</legend>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="month"
          aria-label={`${label} start`}
          placeholder="YYYY-MM"
          className={cx(CONTROL_CLASSES, 'h-9 w-44')}
          value={value.start ?? ''}
          onChange={(event) => {
            onChange({ ...value, start: month(event.target.value) });
          }}
        />
        <span className="text-ink-muted">to</span>
        <input
          type="month"
          aria-label={`${label} end`}
          placeholder="YYYY-MM"
          className={cx(CONTROL_CLASSES, 'h-9 w-44 disabled:opacity-50')}
          disabled={ongoing}
          value={ongoing ? '' : (value.end ?? '')}
          onChange={(event) => {
            onChange({ ...value, end: month(event.target.value) });
          }}
        />
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-accent"
            checked={ongoing}
            onChange={(event) => {
              onChange({ ...value, end: event.target.checked ? PRESENT : null });
            }}
          />
          Present
        </label>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-xs text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
