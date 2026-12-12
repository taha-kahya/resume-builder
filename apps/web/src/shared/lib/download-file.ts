/** Hands a file to the browser as a download named `fileName`. */
export function downloadFile(file: Blob, fileName: string): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // The click has started the download; the URL is not needed after this task.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
}

/** Characters that are not allowed in file names on Windows or macOS. */
const UNSAFE = /[\\/:*?"<>|]+/g;

/** A file name from a title the user typed: unsafe characters become spaces. */
export function toFileName(title: string, extension: string, fallback = 'Untitled'): string {
  const name = title.replace(UNSAFE, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+/, '');
  return `${name || fallback}.${extension}`;
}
