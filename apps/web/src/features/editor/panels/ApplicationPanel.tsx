import { APPLICATION_COPY } from '../../documents/index.ts';
import { ApplicationTextField } from '../fields/ApplicationTextField.tsx';

/** Which job this CV is for. */
export function ApplicationPanel() {
  const { company, role, notes, placeholderHint } = APPLICATION_COPY;
  return (
    <div className="flex flex-col gap-5">
      <h2 className="font-serif text-2xl">Application</h2>
      <p className="text-ink-muted">{placeholderHint}</p>
      <ApplicationTextField name="company" {...company} />
      <ApplicationTextField name="role" {...role} />
      <ApplicationTextField name="notes" multiline {...notes} />
    </div>
  );
}
