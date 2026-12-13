import { ButtonLink, EmptyState } from '../../shared/ui/index.ts';

/**
 * Shown instead of the editor on screens narrower than 1024 px, which can't fit
 * the rail, the form and the preview (docs/product/ui-design.md).
 */
export function NarrowScreenNotice({ className }: { className: string }) {
  return (
    <main className={className}>
      <EmptyState
        level={1}
        title="The editor needs a wider screen"
        description="Open this CV on a screen at least 1024 pixels wide. Your CVs and your profile work here."
        action={<ButtonLink to="/documents">Back to your CVs</ButtonLink>}
      />
    </main>
  );
}
