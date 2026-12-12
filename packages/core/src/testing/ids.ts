let counter = 0;

/** A readable id that is unique within a test file, e.g. "section-3". */
export function uniqueId(prefix: string): string {
  counter += 1;
  return `${prefix}-${String(counter)}`;
}
