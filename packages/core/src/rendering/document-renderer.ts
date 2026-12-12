import type { RenderTree } from './render-tree.ts';

/**
 * What the app needs from a rendering library (the Adapter pattern's target):
 * a view to show and a file to download, both from the same tree, so preview and
 * export can't differ. `TView` is e.g. a React element; `TFile` e.g. a Blob.
 */
export interface DocumentRenderer<TView, TFile> {
  toView(tree: RenderTree): TView;
  toPdf(tree: RenderTree): Promise<TFile>;
}
