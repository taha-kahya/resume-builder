/**
 * Freezes a value and everything inside it, so any later mutation throws
 * (ES modules run in strict mode). Used to keep mementos immutable, and in
 * tests to prove that code under test never mutates its input.
 */
export function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) {
      deepFreeze(child);
    }
  }
  return value;
}
