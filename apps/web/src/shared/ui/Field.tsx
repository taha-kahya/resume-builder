import { useId, type ReactNode } from 'react';

/** Accessibility attributes that link a form control to its label and messages. */
export interface FieldControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
}

export interface FieldProps {
  label: string;
  description?: string | undefined;
  error?: string | undefined;
  children: (control: FieldControlProps) => ReactNode;
}

/** Label above, the control, then help or error text below. */
export function Field({ label, description, error, children }: FieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? description;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children({
        id,
        ...(message !== undefined && { 'aria-describedby': messageId }),
        ...(error !== undefined && { 'aria-invalid': true }),
      })}
      {message !== undefined && (
        <p
          id={messageId}
          className={error === undefined ? 'text-xs text-ink-muted' : 'text-xs text-danger'}
        >
          {message}
        </p>
      )}
    </div>
  );
}
