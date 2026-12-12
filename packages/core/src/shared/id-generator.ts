/**
 * Creates unique ids for new sections and entries. Core runs in the browser and in
 * Node without depending on either, so callers pass their platform's generator,
 * e.g. `() => crypto.randomUUID()`; tests pass predictable ones.
 */
export type IdGenerator = () => string;
