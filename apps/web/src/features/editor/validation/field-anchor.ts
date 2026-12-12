import { fieldKey, type FieldPath } from '@resume-builder/core';

/** Marks the element around a field's inputs, so a finding can jump to it. */
export const FIELD_ANCHOR_ATTRIBUTE = 'data-field';

const FOCUSABLE = 'input, textarea, select, button';

/**
 * Focuses the first input of a field on screen: opens the collapsed entry it is
 * in, then focuses it, which also scrolls it into view. False if the field
 * isn't rendered.
 */
export function focusField(path: FieldPath): boolean {
  const anchor = document.querySelector(
    `[${FIELD_ANCHOR_ATTRIBUTE}="${CSS.escape(fieldKey(path))}"]`,
  );
  const target = anchor?.querySelector<HTMLElement>(FOCUSABLE);
  if (target === null || target === undefined) {
    return false;
  }
  const details = target.closest('details');
  if (details !== null) {
    details.open = true;
  }
  target.focus();
  return true;
}
