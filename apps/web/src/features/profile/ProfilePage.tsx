import { Card, PageHeader, QueryState } from '../../shared/ui/index.ts';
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
      <QueryState
        query={profile}
        loadingLabel="Loading your profile…"
        errorTitle="Couldn't load your profile"
      >
        {({ personal, entries }) => (
          <div className="flex flex-col gap-8">
            <Card className="flex flex-col gap-6">
              <h2 className="font-serif text-2xl">Personal details</h2>
              <PersonalDetailsForm personal={personal} />
            </Card>
            {ENTRY_KIND_ORDER.map((kind) => (
              <EntryKindSection
                key={kind}
                kind={kind}
                entries={entries
                  .filter((entry) => entry.kind === kind)
                  .sort((a, b) => a.position - b.position)}
              />
            ))}
          </div>
        )}
      </QueryState>
    </div>
  );
}
