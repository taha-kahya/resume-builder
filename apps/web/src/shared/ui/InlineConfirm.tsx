import { Button } from './Button.tsx';

export interface InlineConfirmProps {
  /** The question, e.g. "Delete this entry?". */
  prompt: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Asks to confirm a destructive action in place, instead of opening a dialog.
 * It replaces the button that opened it, so focus moves to the safe choice.
 */
export function InlineConfirm({
  prompt,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}: InlineConfirmProps) {
  return (
    <div role="group" aria-label={prompt} className="flex flex-wrap items-center gap-2">
      <span>{prompt}</span>
      <Button variant="danger" onClick={onConfirm}>
        {confirmLabel}
      </Button>
      <Button variant="ghost" autoFocus onClick={onCancel}>
        Keep
      </Button>
    </div>
  );
}
