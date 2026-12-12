import { MAX_LINKS, type PersonalInfo } from '@resume-builder/core';
import { X } from 'lucide-react';

import { Button, IconButton, TextField } from '../../../shared/ui/index.ts';
import { useCommandField } from '../fields/use-command-field.ts';

type Link = PersonalInfo['links'][number];

/** The personal links of this CV; the whole list is one field, so one edit is one command. */
export function LinksEditor() {
  const field = useCommandField({ scope: 'personal', field: 'links' });
  const links = field.value as Link[];
  const update = (index: number, change: Partial<Link>) => {
    field.onChange(links.map((link, i) => (i === index ? { ...link, ...change } : link)));
  };

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1.5 font-medium">Links</legend>
      {links.map((link, index) => (
        <div key={index} className="grid grid-cols-[7rem_1fr_auto] items-start gap-2">
          <TextField
            label={`Link ${index + 1} label`}
            value={link.label}
            onChange={(event) => {
              update(index, { label: event.target.value });
            }}
          />
          <TextField
            label={`Link ${index + 1} URL`}
            type="url"
            value={link.url}
            onChange={(event) => {
              update(index, { url: event.target.value });
            }}
          />
          <IconButton
            label={`Remove link ${index + 1}`}
            className="mt-7"
            onClick={() => {
              field.onChange(links.filter((_, i) => i !== index));
            }}
          >
            <X size={16} strokeWidth={1.5} aria-hidden />
          </IconButton>
        </div>
      ))}
      {field.error && (
        <p role="alert" className="text-xs text-danger">
          {field.error}
        </p>
      )}
      <Button
        className="self-start"
        disabled={links.length >= MAX_LINKS}
        onClick={() => {
          field.onChange([...links, { label: '', url: '' }]);
        }}
      >
        Add link
      </Button>
    </fieldset>
  );
}
