import { useState } from 'react';

import { ProfileUpdatesBanner } from './ProfileUpdatesBanner.tsx';
import { ProfileUpdatesDialog } from './ProfileUpdatesDialog.tsx';
import { useProfileUpdates } from './use-profile-updates.ts';

/** The update banner while the profile has changes for this CV, and the review it opens. */
export function ProfileUpdatesNotice() {
  const updates = useProfileUpdates();
  const [reviewing, setReviewing] = useState(false);
  if (updates === null || updates.pending.length === 0) {
    return null;
  }
  return (
    <>
      <ProfileUpdatesBanner
        count={updates.pending.length}
        onReview={() => {
          setReviewing(true);
        }}
      />
      {reviewing && (
        <ProfileUpdatesDialog
          updates={updates}
          onClose={() => {
            setReviewing(false);
          }}
        />
      )}
    </>
  );
}
