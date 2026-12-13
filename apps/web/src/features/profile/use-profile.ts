import type { PersonalInfo, Profile } from '@resume-builder/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { profileApi } from './profile-api.ts';

export const profileQueryKey = ['profile'] as const;

/** The user's profile. `refetchOnWindowFocus` refreshes it when the user comes back to the tab. */
export function useProfile({ refetchOnWindowFocus = false } = {}) {
  return useQuery({ queryKey: profileQueryKey, queryFn: profileApi.get, refetchOnWindowFocus });
}

/** Saves the personal details and puts the result into the cached profile. */
export function useUpdatePersonal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (personal: PersonalInfo) => profileApi.updatePersonal(personal),
    onSuccess: (details) => {
      queryClient.setQueryData<Profile>(profileQueryKey, (profile) =>
        profile ? { ...profile, ...details } : profile,
      );
    },
  });
}
