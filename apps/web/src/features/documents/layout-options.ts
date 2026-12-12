import { createLayoutRegistry, type LayoutId } from '@resume-builder/core';

export interface LayoutOption {
  id: LayoutId;
  name: string;
  description: string;
}

/** The layouts to offer, in the registry's order, named by the layouts themselves. */
export const LAYOUT_OPTIONS: readonly LayoutOption[] = createLayoutRegistry()
  .list()
  .map(({ id, displayName, description }) => ({ id, name: displayName, description }));
