import type { PersonalInfo } from '@resume-builder/core';

/** The name of each personal detail, as forms and reviews show it. */
export const PERSONAL_FIELD_LABELS: Readonly<Record<keyof PersonalInfo, string>> = {
  fullName: 'Full name',
  headline: 'Headline',
  email: 'Email',
  phone: 'Phone',
  location: 'Location',
  links: 'Links',
};
