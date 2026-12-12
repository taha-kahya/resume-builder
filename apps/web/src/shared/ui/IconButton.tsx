import type { ReactNode } from 'react';

import { Button } from './Button.tsx';
import { cx } from './cx.ts';

export interface IconButtonProps {
  /** Read by screen readers and shown as a tooltip. */
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

/** A ghost button with only an icon; the label names it. */
export function IconButton({
  label,
  onClick,
  disabled = false,
  className,
  children,
}: IconButtonProps) {
  return (
    <Button
      variant="ghost"
      className={cx('px-2', className)}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
