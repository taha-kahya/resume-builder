import type { z } from 'zod';

import type { Link, PersonalInfo, personalInfoSchema } from '../model/personal.ts';
import type { JsonResumeBasics } from './json-resume-schema.ts';
import { withoutEmpty } from './without-empty.ts';

/** Each personal detail's name in JSON Resume `basics`, so problems point into the file. */
export const BASICS_FIELD_NAMES: Readonly<Record<keyof PersonalInfo, string>> = {
  fullName: 'name',
  headline: 'label',
  email: 'email',
  phone: 'phone',
  location: 'location',
  links: 'profiles',
};

/** Fields of `basics` that are imported; the others are reported as skipped. */
export const IMPORTED_BASICS_FIELDS = new Set([...Object.values(BASICS_FIELD_NAMES), 'url']);

/** The label given to `basics.url`, which JSON Resume keeps apart from social profiles. */
const WEBSITE_LABEL = 'Website';
const LOCATION_SEPARATOR = ', ';

export function personalFromJsonResume(
  basics: JsonResumeBasics = {},
): z.input<typeof personalInfoSchema> {
  return {
    fullName: basics.name ?? '',
    headline: basics.label ?? '',
    email: basics.email ?? '',
    phone: basics.phone ?? '',
    location: locationFrom(basics.location),
    links: linksFrom(basics),
  };
}

export function personalToJsonResume(personal: PersonalInfo): JsonResumeBasics {
  return withoutEmpty({
    name: personal.fullName,
    label: personal.headline,
    email: personal.email,
    phone: personal.phone,
    location: locationTo(personal.location),
    profiles: personal.links.map(({ label, url }) => withoutEmpty({ network: label, url })),
  });
}

/** "Istanbul, Türkiye" from its parts; the street address only when there are none. */
function locationFrom(location: JsonResumeBasics['location'] = {}): string {
  const parts = [location.city, location.region, location.countryCode].filter(
    (part): part is string => Boolean(part),
  );
  return parts.length > 0 ? parts.join(LOCATION_SEPARATOR) : (location.address ?? '');
}

/** The reverse of locationFrom: "Istanbul, Türkiye" is city "Istanbul", region "Türkiye". */
function locationTo(location: string): JsonResumeBasics['location'] {
  const [city = '', ...rest] = location.split(LOCATION_SEPARATOR);
  return withoutEmpty({ city, region: rest.join(LOCATION_SEPARATOR) });
}

/** The website, then each social profile that has a URL. */
function linksFrom({ url, profiles = [] }: JsonResumeBasics): Link[] {
  const website = url ? [{ label: WEBSITE_LABEL, url }] : [];
  const social = profiles.flatMap(({ network, username, url: profileUrl }) =>
    profileUrl ? [{ label: network ?? username ?? '', url: profileUrl }] : [],
  );
  return [...website, ...social];
}
