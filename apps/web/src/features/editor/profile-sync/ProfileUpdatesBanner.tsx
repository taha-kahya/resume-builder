import { Button } from '../../../shared/ui/index.ts';

export interface ProfileUpdatesBannerProps {
  /** How many parts of the CV have updates. */
  count: number;
  onReview: () => void;
}

/** Says, under the top bar, that the profile has changed since this CV copied from it. */
export function ProfileUpdatesBanner({ count, onReview }: ProfileUpdatesBannerProps) {
  const parts = count === 1 ? '1 part of this CV' : `${String(count)} parts of this CV`;
  return (
    <div
      role="status"
      className="flex items-center justify-between gap-4 border-b border-accent/30 bg-accent-soft px-4 py-2"
    >
      <p>Your profile has changed: {parts} can be updated. You choose what to bring in.</p>
      <Button onClick={onReview}>Review updates</Button>
    </div>
  );
}
