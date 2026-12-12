import type { ReactNode } from 'react';

export interface PageHeaderProps {
  title: string;
  /** Page-level actions, aligned right. */
  actions?: ReactNode;
}

export function PageHeader({ title, actions }: PageHeaderProps) {
  return (
    <header className="mb-8 flex items-end justify-between gap-4">
      <h1 className="font-serif text-4xl">{title}</h1>
      {actions}
    </header>
  );
}
