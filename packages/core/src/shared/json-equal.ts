/** Deep equality for JSON values: primitives, arrays and plain objects. */
export function isJsonEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) {
    return true;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((item, index) => isJsonEqual(item, b[index]))
    );
  }
  return isObject(a) && isObject(b) && haveEqualProperties(a, b);
}

function haveEqualProperties(a: object, b: object): boolean {
  const aEntries = Object.entries(a);
  const bValues = new Map<string, unknown>(Object.entries(b));
  return (
    aEntries.length === bValues.size &&
    aEntries.every(([key, value]) => bValues.has(key) && isJsonEqual(value, bValues.get(key)))
  );
}

function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}
