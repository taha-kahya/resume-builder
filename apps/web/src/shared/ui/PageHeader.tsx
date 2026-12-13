import type { ReactNode } from 'react';

import { PageTitle } from './PageTitle.tsx';

export interface PageHeaderProps {
  title: string;
  /** Page-level actions, aligned right. */
  actions?: ReactNode;
}

/** The page's heading, which also names the browser tab. */
export function PageHeader({ title, actions }: PageHeaderProps) {
  return (
    <header className="mb-8 flex items-end justify-between gap-4">
      <PageTitle title={title} />
      <h1 className="font-serif text-4xl">{title}</h1>
      {actions}
    </header>
  );
}
