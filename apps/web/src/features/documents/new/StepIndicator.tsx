import { cx } from '../../../shared/ui/index.ts';
import type { WizardStep } from './wizard-steps.ts';

export interface StepIndicatorProps {
  steps: readonly WizardStep[];
  current: number;
}

/** "1 Name and template — 2 Choose entries", with the current step marked. */
export function StepIndicator({ steps, current }: StepIndicatorProps) {
  return (
    <ol className="flex flex-wrap gap-x-6 gap-y-2">
      {steps.map((step, index) => (
        <li
          key={step.id}
          aria-current={index === current ? 'step' : undefined}
          className={cx(
            'flex items-center gap-2',
            index === current ? 'font-medium text-ink' : 'text-ink-muted',
          )}
        >
          <span
            aria-hidden
            className={cx(
              'flex size-6 items-center justify-center rounded-full border text-xs',
              index <= current ? 'border-accent bg-accent text-paper' : 'border-rule',
            )}
          >
            {index + 1}
          </span>
          {step.title}
        </li>
      ))}
    </ol>
  );
}
