import type {
  NewProfileEntry,
  Profile,
  ProfileEntry,
  ProfileEntryOrder,
} from '@resume-builder/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { profileApi } from '../profile-api.ts';
import { profileQueryKey } from '../use-profile.ts';

/** Changes to profile entries; each one updates the cached profile with the API's answer. */
export function useEntryMutations() {
  const queryClient = useQueryClient();
  const updateEntries = (change: (entries: ProfileEntry[]) => ProfileEntry[]) => {
    queryClient.setQueryData<Profile>(profileQueryKey, (profile) =>
      profile ? { ...profile, entries: change(profile.entries) } : profile,
    );
  };

  return {
    add: useMutation({
      mutationFn: (entry: NewProfileEntry) => profileApi.addEntry(entry),
      onSuccess: (added) => {
        updateEntries((entries) => [...entries, added]);
      },
    }),
    update: useMutation({
      mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
        profileApi.updateEntry(id, { data }),
      onSuccess: (updated) => {
        updateEntries((entries) => entries.map((e) => (e.id === updated.id ? updated : e)));
      },
    }),
    remove: useMutation({
      mutationFn: (id: string) => profileApi.deleteEntry(id),
      // Positions of the remaining entries changed on the server: reload them.
      onSuccess: () => queryClient.invalidateQueries({ queryKey: profileQueryKey }),
    }),
    reorder: useMutation({
      mutationFn: (order: ProfileEntryOrder) => profileApi.reorderEntries(order),
      onSuccess: (reordered, { kind }) => {
        updateEntries((entries) => [...entries.filter((e) => e.kind !== kind), ...reordered]);
      },
    }),
  };
}
