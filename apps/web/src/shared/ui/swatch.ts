const SWATCHES = [
  'bg-swatch-1',
  'bg-swatch-2',
  'bg-swatch-3',
  'bg-swatch-4',
  'bg-swatch-5',
  'bg-swatch-6',
] as const;

/** A stable choice from the swatches (djb2 string hash). */
export function swatchFor(key: string): (typeof SWATCHES)[number] {
  let hash = 5381;
  for (const char of key.toLowerCase()) {
    hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  }
  return SWATCHES[hash % SWATCHES.length] ?? SWATCHES[0];
}
