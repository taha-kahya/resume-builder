import type { IdGenerator } from '../shared/id-generator.ts';

let counter = 0;

/** A readable id that is unique within a test file, e.g. "section-3". */
export function uniqueId(prefix: string): string {
  counter += 1;
  return `${prefix}-${String(counter)}`;
}

/** An id generator for tests: "prefix-1", "prefix-2"…, predictable within one generator. */
export function sequentialIds(prefix = 'id'): IdGenerator {
  let count = 0;
  return () => {
    count += 1;
    return `${prefix}-${String(count)}`;
  };
}
