import type { PersonalDetails, PersonalInfo, Profile } from '@resume-builder/core';

import { api } from '../../shared/api/index.ts';

export const profileApi = {
  get: () => api.get<Profile>('/profile'),
  updatePersonal: (personal: PersonalInfo) =>
    api.put<PersonalDetails>('/profile/personal', personal),
};
