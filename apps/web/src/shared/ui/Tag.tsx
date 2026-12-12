import { swatchFor } from './swatch.ts';

export interface TagProps {
  label: string;
  /** Picks the swatch, so the same key (e.g. a company) always gets the same color. */
  swatchKey: string;
}

/** A colored dot and a short label, e.g. the application "Spotify · Backend Intern". */
export function Tag({ label, swatchKey }: TagProps) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs">
      <span aria-hidden className={`size-2 shrink-0 rounded-full ${swatchFor(swatchKey)}`} />
      <span className="truncate">{label}</span>
    </span>
  );
}
