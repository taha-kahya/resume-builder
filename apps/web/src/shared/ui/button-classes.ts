import { cx } from './cx.ts';

const VARIANT_CLASSES = {
  primary: 'bg-accent text-paper hover:bg-accent/90',
  secondary: 'border border-rule bg-paper text-ink hover:bg-desk',
  ghost: 'text-ink hover:bg-ink/5',
  danger: 'bg-danger text-paper hover:bg-danger/90',
} as const;

export type ButtonVariant = keyof typeof VARIANT_CLASSES;

/** Classes of a button, shared by <Button> and links that look like one (<ButtonLink>). */
export function buttonClasses(variant: ButtonVariant, className?: string): string {
  return cx(
    'inline-flex h-9 items-center justify-center gap-2 rounded-control px-4 font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50',
    VARIANT_CLASSES[variant],
    className,
  );
}
