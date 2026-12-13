import type {
  JsonResume,
  NewProfileEntry,
  PersonalDetails,
  PersonalInfo,
  Profile,
  ProfileEntry,
  ProfileImportResult,
  ProfileEntryOrder,
  ProfileEntryPatch,
} from '@resume-builder/core';

import { api } from '../../shared/api/index.ts';

export const profileApi = {
  get: () => api.get<Profile>('/profile'),
  updatePersonal: (personal: PersonalInfo) =>
    api.put<PersonalDetails>('/profile/personal', personal),
  addEntry: (entry: NewProfileEntry) => api.post<ProfileEntry>('/profile/entries', entry),
  updateEntry: (id: string, patch: ProfileEntryPatch) =>
    api.patch<ProfileEntry>(`/profile/entries/${id}`, patch),
  deleteEntry: (id: string) => api.delete(`/profile/entries/${id}`),
  reorderEntries: (order: ProfileEntryOrder) =>
    api.put<ProfileEntry[]>('/profile/entries/order', order),
  exportJsonResume: () => api.get<JsonResume>('/profile/json-resume'),
  /** Posts the file's parsed JSON as it is; the server validates it again. */
  importJsonResume: (file: unknown) => api.post<ProfileImportResult>('/profile/json-resume', file),
};
