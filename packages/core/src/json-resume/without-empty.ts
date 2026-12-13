/** True for values that carry nothing: undefined, null, "", [] and {}. */
export function isEmptyValue(value: unknown): boolean {
  if (value === undefined || value === null || value === '') {
    return true;
  }
  if (Array.isArray(value)) {
    return value.length === 0;
  }
  return typeof value === 'object' && Object.keys(value).length === 0;
}

/** The object without its empty fields, so an export lists only what is filled in. */
export function withoutEmpty<T extends object>(object: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(object).filter(([, value]) => !isEmptyValue(value)),
  ) as Partial<T>;
}
