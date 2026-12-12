import type { DocumentContent, Section } from '../model/document-content.ts';
import { resolvePlaceholders, type ResolvedContent } from '../rendering/placeholders.ts';
import type { RenderTree } from '../rendering/render-tree.ts';
import type { LayoutRegistry } from './layout-registry.ts';

/**
 * From document content to a render tree (the Strategy pattern's context):
 * resolves placeholders, drops what shouldn't be printed, and delegates placement
 * to the layout the document names.
 */
export class RenderPipeline {
  constructor(private readonly layouts: LayoutRegistry) {}

  render(content: DocumentContent): RenderTree {
    const strategy = this.layouts.get(content.layout.id);
    const printable = withPrintableSections(resolvePlaceholders(content));
    return { pageSize: 'A4', theme: content.theme, body: strategy.arrange(printable) };
  }
}

/** Hidden sections, and sections with nothing in them, never reach a layout. */
function withPrintableSections(content: ResolvedContent): ResolvedContent {
  return { ...content, sections: content.sections.filter(isPrintable) };
}

function isPrintable(section: Section): boolean {
  if (!section.visible) {
    return false;
  }
  return section.kind === 'summary' ? section.text.trim() !== '' : section.entries.length > 0;
}
