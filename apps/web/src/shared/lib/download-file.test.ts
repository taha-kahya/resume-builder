import { afterEach, describe, expect, it, vi } from 'vitest';

import { downloadFile, toFileName } from './download-file.ts';

describe('toFileName', () => {
  it('keeps readable titles, including Turkish letters', () => {
    expect(toFileName('Backend CV – Spotify', 'pdf')).toBe('Backend CV – Spotify.pdf');
    expect(toFileName('Ayşe Yılmaz CV', 'pdf')).toBe('Ayşe Yılmaz CV.pdf');
  });

  it('replaces characters file systems reject and falls back when nothing is left', () => {
    expect(toFileName('CV: Spotify / Backend?', 'pdf')).toBe('CV Spotify Backend.pdf');
    expect(toFileName('..hidden', 'pdf')).toBe('hidden.pdf');
    expect(toFileName(' /// ', 'pdf')).toBe('Untitled.pdf');
  });
});

describe('downloadFile', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('clicks a download link for the file', () => {
    const file = new Blob(['%PDF']);
    const createObjectURL = vi.fn((_file: Blob) => 'blob:cv');
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.href).toBe('blob:cv');
      expect(this.download).toBe('CV.pdf');
    });

    downloadFile(file, 'CV.pdf');

    expect(createObjectURL).toHaveBeenCalledWith(file);
    expect(click).toHaveBeenCalledOnce();
  });
});
