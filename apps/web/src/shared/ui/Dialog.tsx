import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** One sentence under the title, read out when the dialog opens. */
  description: string;
  children: ReactNode;
  /** The actions, aligned to the end. */
  footer: ReactNode;
}

/**
 * A modal dialog (Radix): focus moves in and stays inside, Escape and the close
 * button close it, and focus returns to what opened it.
 */
export function Dialog({ open, onOpenChange, title, description, children, footer }: DialogProps) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-ink/30" />
        <RadixDialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[85vh] w-[min(44rem,calc(100vw-2rem))] -translate-1/2 flex-col rounded-card bg-paper shadow-float">
          <header className="flex items-start justify-between gap-4 border-b border-rule px-6 py-4">
            <div className="flex flex-col gap-1">
              <RadixDialog.Title className="font-serif text-2xl">{title}</RadixDialog.Title>
              <RadixDialog.Description className="text-sm text-ink-muted">
                {description}
              </RadixDialog.Description>
            </div>
            <RadixDialog.Close
              aria-label="Close"
              className="rounded-control p-2 text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink"
            >
              <X size={18} strokeWidth={1.5} aria-hidden />
            </RadixDialog.Close>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">{children}</div>
          <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-rule px-6 py-4">
            {footer}
          </footer>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
