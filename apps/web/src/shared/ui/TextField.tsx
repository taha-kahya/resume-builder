import type { ComponentProps } from 'react';

import { CONTROL_CLASSES } from './control-classes.ts';
import { cx } from './cx.ts';
import { Field } from './Field.tsx';

export interface TextFieldProps extends Omit<ComponentProps<'input'>, 'id'> {
  label: string;
  description?: string | undefined;
  error?: string | undefined;
}

export function TextField({ label, description, error, className, ...props }: TextFieldProps) {
  return (
    <Field label={label} description={description} error={error}>
      {(control) => (
        <input className={cx(CONTROL_CLASSES, 'h-9', className)} {...control} {...props} />
      )}
    </Field>
  );
}
