# 0004. Render PDFs in the browser with @react-pdf/renderer

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

Users need a live preview that shows real page boundaries, and a PDF export that matches the preview exactly ([F6](../product/features.md#f6-live-preview-), [F7](../product/features.md#f7-pdf-export-)). The proposal names `@react-pdf/renderer`.

## Decision

- Preview and export are both generated **in the browser** with `@react-pdf/renderer`, from the same `RenderTree`.
- The library is used **only** through the `ReactPdfAdapter` ([Adapter](../design-patterns/adapter.md)).
- Fonts are a fixed set bundled with the app and registered once.
- Preview rendering is debounced (~400 ms), and outdated renders are discarded.

## Alternatives considered

- **HTML preview + server-side PDF with headless Chrome (Puppeteer).** Pixel-accurate HTML, but the preview and the PDF come from different engines and can differ. It also adds a heavy server dependency and makes hosting harder.
- **Browser print-to-PDF.** Output varies by browser, and page breaks are hard to control.
- **Server-side react-pdf.** Possible, but it adds a network round trip to every preview update for no benefit.

## Consequences

- Preview and export can't drift apart, since they come from one pipeline.
- No PDF infrastructure on the server, which keeps a free-tier live demo realistic.
- react-pdf has its own layout engine: limited CSS (flexbox subset) and fonts must be registered. Two-column page breaks need to be checked early.
- Rendering cost is on the client. Debouncing keeps typing responsive; very long documents may preview with a slight delay.
- Swapping the library later only affects the adapter.
