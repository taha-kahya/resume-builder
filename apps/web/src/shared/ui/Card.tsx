import type { ComponentProps } from 'react';

import { cx } from './cx.ts';

/** A paper panel on the desk. */
export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cx('rounded-card border border-rule bg-paper p-6', className)} {...props} />
  );
}
