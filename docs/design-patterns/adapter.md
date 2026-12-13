# Adapter

> **Intent:** Convert the interface of a class into another interface clients expect. Adapter lets classes work together that couldn't otherwise because of **incompatible interfaces**.

## Problem in this application

Preview and export ([F6](../product/features.md#f6-live-preview-), [F7](../product/features.md#f7-pdf-export-)) are produced with `@react-pdf/renderer`. Its interface is a set of React primitives (`<Document>`, `<Page>`, `<View>`, `<Text>`), a style system and a `pdf()` function. That doesn't match our domain: we have a layout-neutral `RenderTree` ([Strategy](strategy.md)), and the rest of the app just wants to "render this tree" or "give me a PDF".

If react-pdf calls were spread through the code:
- layouts and UI would depend directly on a third-party API (a *vendor lock-in* smell);
- replacing or upgrading the library would touch many files;
- layout logic could only be tested by producing PDFs.

## Participants

| GoF role | Our class | Responsibility |
|---|---|---|
| **Target** | `DocumentRenderer<TView, TFile>` (in `core`) | The interface clients use: `toView(tree)`, `toPdf(tree)`. `TFile` is generic because `core` doesn't depend on browser types such as `Blob` |
| **Adaptee** | `@react-pdf/renderer` | Third-party library with its own API |
| **Adapter** | `ReactPdfAdapter` (in `web`) | Implements `DocumentRenderer` by translating render nodes into react-pdf elements and styles |
| **Client** | `useRenderPdf`, shared by the preview (`usePreviewPdf`) and export (`useExportPdf`) | Depends only on `DocumentRenderer` |

This is an **object adapter**: it uses react-pdf by composition, not inheritance.

## Class diagram

```mermaid
classDiagram
    class DocumentRenderer~TView~ {
        <<interface>>
        +toView(tree: RenderTree) TView
        +toPdf(tree: RenderTree) Promise~Blob~
    }
    class ReactPdfAdapter {
        -NODE_RENDERERS: map of node type → renderer
        -stylesFor(theme) PdfStyles
        +toView(tree) ReactElement
        +toPdf(tree) Promise~Blob~
        -renderNode(node: RenderNode) ReactElement
    }
    class ReactPdf {
        <<adaptee, @react-pdf/renderer>>
        Document, Page, View, Text, Link
        StyleSheet.create()
        Font.register()
        pdf(element).toBlob()
    }
    class PreviewPane {
        <<client>>
    }
    class useExportPdf {
        <<client>>
    }

    DocumentRenderer~TView~ <|.. ReactPdfAdapter
    ReactPdfAdapter --> ReactPdf : delegates to
    PreviewPane --> DocumentRenderer~TView~
    useExportPdf --> DocumentRenderer~TView~
```

## How the translation works

| `RenderNode` | react-pdf |
|---|---|
| `row` | `<View style={{ flexDirection: 'row', gap, justifyContent }}>` |
| `column` | `<View wrap={!keepTogether} style={{ gap, flex: widthRatio, …tint }}>` |
| `heading` | `<Text style={styles.heading[level]}>` |
| `text` | `<Text style={styles.text[tone]}>` |
| `list` | `<View>` of bulleted `<Text>` rows |
| `link` | `<Link src={href}>` |
| `divider` | `<View style={styles.divider}>` |

- Node translation uses a **lookup map** typed as `{ [K in RenderNode['type']]: (node) => ReactElement }`. TypeScript reports a missing node type as a compile error, and there's no long `switch`.
- `Theme` → react-pdf styles happens in one place (`stylesFor(theme)` in `styles.ts`), cached per theme: font family and size, accent color, and spacing tokens scaled by the theme's spacing.
- Font registration (`Font.register`) happens once, inside the adapter module. Nothing else in the app knows about fonts at the library level. The fonts (Inter and Source Serif 4, SIL Open Font License) are bundled as full TTF files: react-pdf takes one file per weight and style, so subsetted web fonts would lose letters such as Turkish ı and ş. Hyphenation is turned off.

## Code location and tests

| What | Where |
|---|---|
| Target interface | [`document-renderer.ts`](../../packages/core/src/rendering/document-renderer.ts) |
| Adapter | [`ReactPdfAdapter.tsx`](../../apps/web/src/features/rendering/react-pdf/ReactPdfAdapter.tsx), with [`node-renderers.tsx`](../../apps/web/src/features/rendering/react-pdf/node-renderers.tsx), [`styles.ts`](../../apps/web/src/features/rendering/react-pdf/styles.ts) and [`fonts.ts`](../../apps/web/src/features/rendering/react-pdf/fonts.ts) |
| How clients get it | [`rendering-services.ts`](../../apps/web/src/features/rendering/rendering-services.ts) (loads the adapter on first use) |
| Clients | [`use-render-pdf.ts`](../../apps/web/src/features/rendering/use-render-pdf.ts), used by [`use-preview-pdf.ts`](../../apps/web/src/features/editor/preview/use-preview-pdf.ts) (`PreviewPane`) and [`use-export-pdf.ts`](../../apps/web/src/features/editor/export/use-export-pdf.ts) |

Tests ([`ReactPdfAdapter.test.tsx`](../../apps/web/src/features/rendering/react-pdf/ReactPdfAdapter.test.tsx), [`ReactPdfAdapter.pdf.test.tsx`](../../apps/web/src/features/rendering/react-pdf/ReactPdfAdapter.pdf.test.tsx), the fake in [`test/rendering.ts`](../../apps/web/src/test/rendering.ts)):
- each node type maps to the expected react-pdf element and style;
- clients are tested with a **fake `DocumentRenderer`**, which proves they don't depend on react-pdf;
- one smoke test produces a real PDF blob from a sample tree.

## Trade-offs and alternatives

| Alternative | Why not |
|---|---|
| **Use react-pdf directly in layout components** | Simple at first, but ties layouts, UI and tests to the library. |
| **Generate HTML and print to PDF** (e.g. browser print or headless Chrome on a server) | Print output varies between browsers; a server-side browser adds heavy infrastructure. See [ADR-0004](../decisions/0004-client-side-pdf-rendering.md). |

**Cost:** one more layer to maintain. It is small (about one function per node type), and it's the only place the PDF library appears.
