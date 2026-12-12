import type { ComponentProps } from 'react';

import { cx } from './cx.ts';

const VARIANT_CLASSES = {
  primary: 'bg-accent text-paper hover:bg-accent/90',
  secondary: 'border border-rule bg-paper text-ink hover:bg-desk',
  ghost: 'text-ink hover:bg-ink/5',
  danger: 'bg-danger text-paper hover:bg-danger/90',
} as const;

export type ButtonVariant = keyof typeof VARIANT_CLASSES;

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
  return (
    <button
      type={type}
      className={cx(
        'inline-flex h-9 items-center justify-center gap-2 rounded-control px-4 font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
