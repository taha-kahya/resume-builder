import { Font } from '@react-pdf/renderer';
import type { FONT_IDS } from '@resume-builder/core';

type FontId = (typeof FONT_IDS)[number];

/** Where a bundled font file is: a URL in the browser, a file path when tests run in Node. */
function fontSource(url: URL): string {
  return url.protocol === 'file:' ? decodeURIComponent(url.pathname) : url.href;
}

/*
 * Bundled with the app (SIL Open Font License, see fonts/OFL-*.txt), so a PDF
 * looks the same on every machine. Full character sets, including Turkish letters.
 * Vite needs each `new URL(…, import.meta.url)` written out to bundle the file.
 */
const FONT_FILES: Readonly<Record<FontId, { family: string; files: Record<string, URL> }>> = {
  inter: {
    family: 'Inter',
    files: {
      '400-normal': new URL('./fonts/inter-400-normal.ttf', import.meta.url),
      '400-italic': new URL('./fonts/inter-400-italic.ttf', import.meta.url),
      '700-normal': new URL('./fonts/inter-700-normal.ttf', import.meta.url),
      '700-italic': new URL('./fonts/inter-700-italic.ttf', import.meta.url),
    },
  },
  'source-serif': {
    family: 'Source Serif 4',
    files: {
      '400-normal': new URL('./fonts/source-serif-400-normal.ttf', import.meta.url),
      '400-italic': new URL('./fonts/source-serif-400-italic.ttf', import.meta.url),
      '700-normal': new URL('./fonts/source-serif-700-normal.ttf', import.meta.url),
      '700-italic': new URL('./fonts/source-serif-700-italic.ttf', import.meta.url),
    },
  },
};

/** The family name to use in styles for a theme font. */
export function fontFamilyOf(id: FontId): string {
  return FONT_FILES[id].family;
}

let registered = false;

/** Registers the bundled fonts with react-pdf, once. The only place that knows font files. */
export function registerFonts(): void {
  if (registered) {
    return;
  }
  for (const { family, files } of Object.values(FONT_FILES)) {
    Font.register({
      family,
      fonts: Object.entries(files).map(([variant, url]) => {
        const [weight, style] = variant.split('-');
        return {
          src: fontSource(url),
          fontWeight: Number(weight),
          fontStyle: style as 'normal' | 'italic',
        };
      }),
    });
  }
  // CVs read better without words broken across lines.
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}
