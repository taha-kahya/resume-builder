import { zodResolver } from '@hookform/resolvers/zod';
import { assertNever, type Profile } from '@resume-builder/core';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { FormProvider, useForm } from 'react-hook-form';

import { Button, Card } from '../../../shared/ui/index.ts';
import { BasicsStep } from './BasicsStep.tsx';
import { ApplicationStep } from './ApplicationStep.tsx';
import { EntriesStep } from './EntriesStep.tsx';
import { StepIndicator } from './StepIndicator.tsx';
import { wizardSchema, type WizardValues } from './wizard-form.ts';
import { WIZARD_STEPS, type WizardStepId } from './wizard-steps.ts';

export interface NewDocumentWizardProps {
  profile: Profile;
  onCreate: (values: WizardValues) => Promise<void>;
}

/** Collects a new CV step by step; nothing is created until the last step. */
export function NewDocumentWizard({ profile, onCreate }: NewDocumentWizardProps) {
  const form = useForm<WizardValues>({
    resolver: zodResolver(wizardSchema),
    defaultValues: {
      title: '',
      layout: 'single-column',
      profileEntryIds: profile.entries.map((entry) => entry.id),
      application: { company: '', role: '', notes: '' },
    },
  });
  const [current, setCurrent] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const step = WIZARD_STEPS[current] ?? WIZARD_STEPS[0];
  const isLast = current === WIZARD_STEPS.length - 1;

  // The step's heading takes focus, so screen readers announce the new step.
  const goTo = (index: number) => {
    flushSync(() => {
      setCurrent(index);
    });
    headingRef.current?.focus();
  };
  const next = async () => {
    if (await form.trigger(step.fields)) {
      goTo(current + 1);
    }
  };
  const create = form.handleSubmit(async (values) => {
    try {
      await onCreate(values);
    } catch {
      form.setError('root', { message: "Couldn't create the CV. Please try again." });
    }
  });

  return (
    <FormProvider {...form}>
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          // Enter or the primary button: next step, or create on the last one.
          event.preventDefault();
          void (isLast ? create(event) : next());
        }}
      >
        <StepIndicator steps={WIZARD_STEPS} current={current} />
        <Card className="flex flex-col gap-6">
          <h2 ref={headingRef} tabIndex={-1} className="font-serif text-2xl outline-none">
            {step.title}
          </h2>
          {renderStep(step.id, profile)}
        </Card>
        {form.formState.errors.root && (
          <p role="alert" className="text-danger">
            {form.formState.errors.root.message}
          </p>
        )}
        <div className="flex justify-between">
          <Button
            variant="ghost"
            disabled={current === 0}
            onClick={() => {
              goTo(current - 1);
            }}
          >
            Back
          </Button>
          <Button type="submit" variant="primary" disabled={form.formState.isSubmitting}>
            {isLast ? 'Create CV' : 'Next'}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}

function renderStep(id: WizardStepId, profile: Profile) {
  switch (id) {
    case 'basics':
      return <BasicsStep />;
    case 'entries':
      return <EntriesStep entries={profile.entries} />;
    case 'application':
      return <ApplicationStep />;
    default:
      return assertNever(id);
  }
}
