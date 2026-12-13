const APP_NAME = 'Resume Builder';

/**
 * Sets the browser tab's title, which screen readers announce when a page opens.
 * React moves the <title> element into the document head.
 */
export function PageTitle({ title }: { title: string }) {
  return <title>{`${title} · ${APP_NAME}`}</title>;
}
