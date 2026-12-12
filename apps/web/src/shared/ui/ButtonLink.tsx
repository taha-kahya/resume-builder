import { Link, type LinkProps } from 'react-router';

import { buttonClasses, type ButtonVariant } from './button-classes.ts';

export interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
}

/** Navigation that looks like a button, e.g. "New CV". */
export function ButtonLink({ variant = 'secondary', className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClasses(variant, className)} {...props} />;
}
