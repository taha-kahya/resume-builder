import { LAYOUT_IDS } from '@resume-builder/core';
import { useFormContext, useWatch } from 'react-hook-form';

import { DocumentThumbnail } from '../DocumentThumbnail.tsx';
import { LAYOUT_OPTIONS } from '../layout-options.ts';
import type { WizardValues } from './wizard-form.ts';

/** The template choice, as radio cards that preview the layout with the typed title. */
export function LayoutPicker() {
  const { register } = useFormContext<WizardValues>();
  const title = useWatch<WizardValues, 'title'>({ name: 'title' });

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1.5 font-medium">Template</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        {LAYOUT_IDS.map((layout) => (
          <label
            key={layout}
            className="flex cursor-pointer gap-4 rounded-card border border-rule bg-paper p-4 transition-colors has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input type="radio" value={layout} className="sr-only" {...register('layout')} />
            <div className="w-20 shrink-0">
              <DocumentThumbnail title={title || 'Your CV'} layout={layout} />
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-medium">{LAYOUT_OPTIONS[layout].name}</span>
              <span className="text-xs text-ink-muted">{LAYOUT_OPTIONS[layout].description}</span>
            </div>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
