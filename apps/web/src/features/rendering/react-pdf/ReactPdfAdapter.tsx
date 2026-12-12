import { Document, Page, pdf, type DocumentProps } from '@react-pdf/renderer';
import type { DocumentRenderer, RenderNode, RenderTree } from '@resume-builder/core';
import { cloneElement, type ReactElement } from 'react';

import { registerFonts } from './fonts.ts';
import { renderNode, type RenderContext } from './node-renderers.tsx';
import { stylesFor } from './styles.ts';

/**
 * Renders our layout-neutral RenderTree with @react-pdf/renderer (the Adapter
 * pattern). The only code in the app that uses the PDF library.
 */
/** The view: a react-pdf document element, shown by react-pdf's viewer or turned into a PDF. */
export type PdfView = ReactElement<DocumentProps>;

export class ReactPdfAdapter implements DocumentRenderer<PdfView, Blob> {
  constructor() {
    registerFonts();
  }

  toView(tree: RenderTree): PdfView {
    const styles = stylesFor(tree.theme);
    const context: RenderContext = {
      styles,
      render: (node: RenderNode, key: number) => cloneElement(renderNode(node, context), { key }),
    };
    return (
      <Document>
        <Page size={tree.pageSize} style={styles.sheet.page}>
          {tree.body.map(context.render)}
        </Page>
      </Document>
    );
  }

  toPdf(tree: RenderTree): Promise<Blob> {
    return pdf(this.toView(tree)).toBlob();
  }
}
