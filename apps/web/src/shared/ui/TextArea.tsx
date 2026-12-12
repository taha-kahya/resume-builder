import type { ComponentProps } from 'react';

import { CONTROL_CLASSES } from './control-classes.ts';
import { cx } from './cx.ts';
import { Field } from './Field.tsx';

export interface TextAreaProps extends Omit<ComponentProps<'textarea'>, 'id'> {
  label: string;
  description?: string | undefined;
  error?: string | undefined;
}

export function TextArea({
  label,
  description,
  error,
  className,
  rows = 4,
  ...props
}: TextAreaProps) {
  return (
    <Field label={label} description={description} error={error}>
      {(control) => (
        <textarea
          rows={rows}
          className={cx(CONTROL_CLASSES, 'py-2 leading-relaxed', className)}
          {...control}
          {...props}
        />
      )}
    </Field>
  );
}
