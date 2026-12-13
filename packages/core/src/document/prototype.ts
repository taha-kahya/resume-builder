/**
 * An object that can copy itself (the Prototype pattern): callers get a correct
 * copy without knowing the object's structure. See docs/design-patterns/prototype.md.
 */
export interface Prototype<T> {
  clone(): T;
}
