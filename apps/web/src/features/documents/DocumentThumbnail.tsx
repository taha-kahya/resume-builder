import type { LayoutId } from '@resume-builder/core';

import { cx, Sheet } from '../../shared/ui/index.ts';

/** Bars of text, in percent of the line width. */
const LINES = [90, 75, 82, 60];

/**
 * A stylized first page: the title and an outline of text, arranged like the
 * document's layout. A real render of the page replaces it later.
 */
export function DocumentThumbnail({ title, layout }: { title: string; layout: LayoutId }) {
  return (
    <Sheet aria-hidden className="flex flex-col gap-3 p-[8%]">
      <p className="truncate font-serif text-lg leading-tight">{title}</p>
      <div className="h-px bg-rule" />
      <div className={cx('flex flex-1 gap-3', layout === 'single-column' && 'flex-col')}>
        {layout === 'two-column' && <div className="w-1/3 rounded-sm bg-desk" />}
        <div className="flex flex-1 flex-col gap-1.5">
          {LINES.map((width, index) => (
            <div key={index} className="h-1 rounded-full bg-rule" style={{ width: `${width}%` }} />
          ))}
        </div>
      </div>
    </Sheet>
  );
}
