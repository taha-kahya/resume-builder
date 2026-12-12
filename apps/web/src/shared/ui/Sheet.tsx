import type { ComponentProps } from 'react';

import { cx } from './cx.ts';

/** The CV page: an A4 sheet of paper, square-cornered, with a soft paper shadow. */
export function Sheet({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cx('aspect-[210/297] w-full bg-paper shadow-sheet', className)} {...props} />
  );
}
