import type { Link, PersonalInfo } from '../model/personal.ts';

type TextField = Exclude<keyof PersonalInfo, 'links'>;
const TEXT_FIELDS = [
  'fullName',
  'headline',
  'email',
  'phone',
  'location',
] as const satisfies readonly TextField[];

/**
 * Imported personal details never overwrite: each empty field takes the imported
 * value, and imported links are added after the current ones unless their URL is
 * already there. The result may hold more links than allowed; saving rejects it.
 */
export function fillPersonalInfo(current: PersonalInfo, imported: PersonalInfo): PersonalInfo {
  const filled = { ...current };
  for (const field of TEXT_FIELDS) {
    if (filled[field].trim() === '') {
      filled[field] = imported[field];
    }
  }
  return { ...filled, links: mergeLinks(current.links, imported.links) };
}

function mergeLinks(current: readonly Link[], imported: readonly Link[]): Link[] {
  const urls = new Set(current.map((link) => link.url));
  return [...current, ...imported.filter((link) => !urls.has(link.url))];
}
