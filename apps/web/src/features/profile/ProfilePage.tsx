import { Card, EmptyState, PageHeader } from '../../shared/ui/index.ts';
import { ENTRY_KIND_ORDER } from './entries/entry-kinds.ts';
import { EntryKindSection } from './entries/EntryKindSection.tsx';
import { JsonResumeActions } from './json-resume/JsonResumeActions.tsx';
import { PersonalDetailsForm } from './PersonalDetailsForm.tsx';
import { useProfile } from './use-profile.ts';

/** Personal details and reusable entries: everything CVs are built from. */
export function ProfilePage() {
  const profile = useProfile();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Profile"
        actions={profile.data && <JsonResumeActions profile={profile.data} />}
      />
      {profile.isPending && <p className="text-ink-muted">Loading your profile…</p>}
      {profile.isError && (
        <EmptyState
          title="Couldn't load your profile"
          description="Check your connection and reload the page."
        />
      )}
      {profile.data && (
        <div className="flex flex-col gap-8">
          <Card className="flex flex-col gap-6">
            <h2 className="font-serif text-2xl">Personal details</h2>
            <PersonalDetailsForm personal={profile.data.personal} />
          </Card>
          {ENTRY_KIND_ORDER.map((kind) => (
            <EntryKindSection
              key={kind}
              kind={kind}
              entries={profile.data.entries
                .filter((entry) => entry.kind === kind)
                .sort((a, b) => a.position - b.position)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
