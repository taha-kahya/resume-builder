import { LayoutRegistry } from './layout-registry.ts';
import { RenderPipeline } from './render-pipeline.ts';
import { SingleColumnLayout } from './single-column-layout.ts';

/** Every built-in layout; the template picker lists them in this order. */
export function createLayoutRegistry(): LayoutRegistry {
  return new LayoutRegistry().register(new SingleColumnLayout());
}

/** The pipeline with every built-in layout, for preview and export. */
export function createRenderPipeline(): RenderPipeline {
  return new RenderPipeline(createLayoutRegistry());
}
