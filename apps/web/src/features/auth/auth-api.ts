import type { AccessTokenResponse, Credentials, CurrentUser } from '@resume-builder/core';

import { api } from '../../shared/api/index.ts';

export const authApi = {
  login: (credentials: Credentials) => api.post<AccessTokenResponse>('/auth/login', credentials),
  register: (credentials: Credentials) =>
    api.post<AccessTokenResponse>('/auth/register', credentials),
  currentUser: () => api.get<CurrentUser>('/auth/me'),
};
