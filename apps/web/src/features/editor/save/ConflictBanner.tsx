import { Button } from '../../../shared/ui/index.ts';

/** Shown when another tab or device saved this CV first; nothing here was overwritten. */
export function ConflictBanner() {
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-4 border-b border-mark/40 bg-mark/10 px-4 py-2"
    >
      <p>
        This CV was changed in another tab or on another device. Your latest edits here were not
        saved, so nothing was overwritten.
      </p>
      <Button
        onClick={() => {
          window.location.reload();
        }}
      >
        Reload
      </Button>
    </div>
  );
}
