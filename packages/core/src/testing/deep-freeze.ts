/**
 * Freezes a value and everything inside it. Pass frozen input to code under test:
 * any mutation then throws (ES modules run in strict mode), proving the code is pure.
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
