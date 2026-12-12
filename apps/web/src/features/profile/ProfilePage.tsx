import { Card, EmptyState, PageHeader } from '../../shared/ui/index.ts';
import { PersonalDetailsForm } from './PersonalDetailsForm.tsx';
import { useProfile } from './use-profile.ts';

/** Personal details and reusable entries: everything CVs are built from. */
export function ProfilePage() {
  const profile = useProfile();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Profile" />
      {profile.isPending && <p className="text-ink-muted">Loading your profile…</p>}
      {profile.isError && (
        <EmptyState
          title="Couldn't load your profile"
          description="Check your connection and reload the page."
        />
      )}
      {profile.data && (
        <Card className="flex flex-col gap-6">
          <h2 className="font-serif text-2xl">Personal details</h2>
          <PersonalDetailsForm personal={profile.data.personal} />
        </Card>
      )}
    </div>
  );
}
