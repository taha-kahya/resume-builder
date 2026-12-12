import { useFormContext, useWatch } from 'react-hook-form';

import { LayoutCard } from '../LayoutCard.tsx';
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
        {LAYOUT_OPTIONS.map((layout) => (
          <LayoutCard
            key={layout.id}
            layout={layout}
            title={title || 'Your CV'}
            input={register('layout')}
          />
        ))}
      </div>
    </fieldset>
  );
}
