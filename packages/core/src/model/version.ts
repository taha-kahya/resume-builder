import { z } from 'zod';

/** Incremented on every edit to a profile entry or to personal details, starting at 1. */
export const versionSchema = z.number().int().min(1);
