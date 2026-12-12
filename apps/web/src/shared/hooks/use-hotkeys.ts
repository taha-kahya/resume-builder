import { useEffect, useRef } from 'react';

/** Shortcut → handler, e.g. { 'mod+z': undo }. "mod" is ⌘ on Apple devices, Ctrl elsewhere. */
export type Hotkeys = Record<string, () => void>;

/** Whether a key event is the shortcut, e.g. "mod+shift+z". Modifiers must match exactly. */
export function matchesShortcut(event: KeyboardEvent, shortcut: string): boolean {
  const parts = shortcut.toLowerCase().split('+');
  const key = parts.at(-1);
  return (
    event.key.toLowerCase() === key &&
    (event.metaKey || event.ctrlKey) === parts.includes('mod') &&
    event.shiftKey === parts.includes('shift') &&
    event.altKey === parts.includes('alt')
  );
}

/**
 * Runs a handler when its shortcut is pressed anywhere in the page, including in
 * text inputs, and stops the browser's own action for it.
 */
export function useHotkeys(hotkeys: Hotkeys): void {
  // The latest handlers, without re-subscribing on every render.
  const latest = useRef(hotkeys);
  useEffect(() => {
    latest.current = hotkeys;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const entry = Object.entries(latest.current).find(([shortcut]) =>
        matchesShortcut(event, shortcut),
      );
      if (entry) {
        event.preventDefault();
        entry[1]();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);
}
