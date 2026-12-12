// @vitest-environment node
import { aTheme } from '@resume-builder/core/testing';
import { describe, expect, it } from 'vitest';

import { ReactPdfAdapter } from './ReactPdfAdapter.tsx';

describe('ReactPdfAdapter (real PDF)', () => {
  it('produces a PDF with the bundled fonts, including Turkish letters', async () => {
    const blob = await new ReactPdfAdapter().toPdf({
      pageSize: 'A4',
      theme: aTheme({ fontFamily: 'source-serif' }),
      body: [
        { type: 'heading', level: 1, text: 'Ayşe Yılmaz' },
        { type: 'text', text: 'Sabancı Üniversitesi · İstanbul', tone: 'muted', italic: true },
        { type: 'list', items: ['Çok güzel ğ'] },
      ],
    });

    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
    expect(bytes.length).toBeGreaterThan(1000);
  }, 20_000);
});
