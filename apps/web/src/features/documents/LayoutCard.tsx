import type { ComponentProps } from 'react';

import { DocumentThumbnail } from './DocumentThumbnail.tsx';
import type { LayoutOption } from './layout-options.ts';

export interface LayoutCardProps {
  layout: LayoutOption;
  /** Shown on the thumbnail. */
  title: string;
  /** The radio input's props: its name, checked state and change handler. */
  input: Omit<ComponentProps<'input'>, 'type' | 'value'>;
}

/** One template as a radio card: a thumbnail of the layout, its name and description. */
export function LayoutCard({ layout, title, input }: LayoutCardProps) {
  return (
    <label className="flex cursor-pointer gap-4 rounded-card border border-rule bg-paper p-4 transition-colors has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-accent">
      <input type="radio" value={layout.id} className="sr-only" {...input} />
      <div className="w-20 shrink-0">
        <DocumentThumbnail title={title} layout={layout.id} />
      </div>
      <div className="flex flex-col gap-1">
        <span className="font-medium">{layout.name}</span>
        <span className="text-xs text-ink-muted">{layout.description}</span>
      </div>
    </label>
  );
}
