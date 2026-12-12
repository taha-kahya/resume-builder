import type { WizardValues } from './wizard-form.ts';

export type WizardStepId = 'basics' | 'entries';

export interface WizardStep {
  id: WizardStepId;
  title: string;
  /** Validated before moving on to the next step. */
  fields: readonly (keyof WizardValues)[];
}

/** The wizard's steps, in order. A new step is one entry here plus its component. */
export const WIZARD_STEPS = [
  { id: 'basics', title: 'Name and template', fields: ['title', 'layout'] },
  { id: 'entries', title: 'Choose entries', fields: ['profileEntryIds'] },
] as const satisfies readonly WizardStep[];
