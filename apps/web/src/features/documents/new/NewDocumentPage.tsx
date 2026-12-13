import { useNavigate } from 'react-router';

import { useProfile } from '../../profile/index.ts';
import { PageHeader, QueryState } from '../../../shared/ui/index.ts';
import { useCreateDocument } from '../use-documents.ts';
import { NewDocumentWizard } from './NewDocumentWizard.tsx';
import type { WizardValues } from './wizard-form.ts';

/** /documents/new: the new-CV wizard, filled from the profile. */
export function NewDocumentPage() {
  const profile = useProfile();
  const createDocument = useCreateDocument();
  const navigate = useNavigate();

  const create = async (values: WizardValues) => {
    const document = await createDocument.mutateAsync(values);
    await navigate(`/documents/${document.id}`);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="New CV" />
      <QueryState
        query={profile}
        loadingLabel="Loading your profile…"
        errorTitle="Couldn't load your profile"
      >
        {(data) => <NewDocumentWizard profile={data} onCreate={create} />}
      </QueryState>
    </div>
  );
}
