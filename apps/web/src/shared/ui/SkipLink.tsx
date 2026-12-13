/** The id of the page's <main>, the target of the skip link. */
export const MAIN_CONTENT_ID = 'main-content';

/**
 * The first stop for keyboard users: jumps past the top bar to the page's main
 * content. Hidden until it gets focus.
 */
export function SkipLink() {
  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      className="sr-only rounded-control bg-paper px-3 py-2 font-medium text-accent shadow-float focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
    >
      Skip to main content
    </a>
  );
}
