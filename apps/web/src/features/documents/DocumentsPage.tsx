import { EmptyState, PageHeader } from '../../shared/ui/index.ts';

/** The dashboard. Lists the user's CVs once documents exist (Phase 3). */
export function DocumentsPage() {
  return (
    <>
      <PageHeader title="Your CVs" />
      <EmptyState
        title="No CVs yet"
        description="Fill in your profile first; every CV you create starts from it."
      />
    </>
  );
}
