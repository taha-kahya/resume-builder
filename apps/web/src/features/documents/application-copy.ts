/** Labels and help for the application context, the same in the wizard and the editor. */
export const APPLICATION_COPY = {
  company: { label: 'Target company', placeholder: 'Spotify' },
  role: { label: 'Target role', placeholder: 'Backend Intern' },
  notes: {
    label: 'Notes',
    description: 'For you only, e.g. the job post. Not shown on the CV.',
  },
  placeholderHint:
    'Write {{company}} or {{role}} in any text of the CV; the preview and PDF fill them in.',
} as const;
