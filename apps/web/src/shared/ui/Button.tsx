import type { ComponentProps } from 'react';

import { buttonClasses, type ButtonVariant } from './button-classes.ts';

export interface ButtonProps extends ComponentProps<'button'> {
  /** Use at most one primary button per view. */
  variant?: ButtonVariant;
}

export function Button({
  variant = 'secondary',
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />;
}
