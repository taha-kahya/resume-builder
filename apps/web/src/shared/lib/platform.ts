/** True on macOS and iOS, where shortcuts use ⌘ instead of Ctrl. */
export function isApplePlatform(): boolean {
  return /mac|iphone|ipad/i.test(navigator.userAgent);
}

/** "mod+shift+z" → "⌘⇧Z" on Apple devices, "Ctrl+Shift+Z" elsewhere. */
export function formatShortcut(shortcut: string, apple = isApplePlatform()): string {
  const parts = shortcut.split('+');
  if (apple) {
    const symbols: Record<string, string> = { mod: '⌘', shift: '⇧', alt: '⌥' };
    return parts.map((part) => symbols[part] ?? part.toUpperCase()).join('');
  }
  const names: Record<string, string> = { mod: 'Ctrl', shift: 'Shift', alt: 'Alt' };
  return parts.map((part) => names[part] ?? part.toUpperCase()).join('+');
}
