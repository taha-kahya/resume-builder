/**
 * Marks a branch that must be unreachable. Used as the default case of an
 * exhaustive switch over a union: if a new variant is added and not handled,
 * the call stops compiling.
 */
export function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${JSON.stringify(value)}`);
}
