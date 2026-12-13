import type { Profile } from '@resume-builder/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { downloadFile, toFileName } from '../../../shared/lib/download-file.ts';
import { profileApi } from '../profile-api.ts';
import { profileQueryKey } from '../use-profile.ts';

/** Imports a parsed JSON Resume file and puts the updated profile into the cache. */
export function useImportJsonResume() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: unknown) => profileApi.importJsonResume(file),
    onSuccess: ({ profile }) => {
      queryClient.setQueryData<Profile>(profileQueryKey, profile);
    },
  });
}

/** Downloads the profile as a JSON Resume file named after the user. */
export function useExportJsonResume() {
  return useMutation({
    mutationFn: async () => {
      const resume = await profileApi.exportJsonResume();
      const file = new Blob([JSON.stringify(resume, null, 2)], { type: 'application/json' });
      downloadFile(
        file,
        toFileName(`${resume.basics?.name ?? ''} resume`.trim(), 'json', 'resume'),
      );
    },
  });
}
