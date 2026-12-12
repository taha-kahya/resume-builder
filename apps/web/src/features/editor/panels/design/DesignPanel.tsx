import { SetLayoutCommand, UpdateThemeCommand, type Theme } from '@resume-builder/core';
import { useId } from 'react';

import { ChoiceGroup, Field } from '../../../../shared/ui/index.ts';
import { CONTROL_CLASSES } from '../../../../shared/ui/control-classes.ts';
import { LAYOUT_OPTIONS, LayoutCard } from '../../../documents/index.ts';
import { useEditor } from '../../state/editor-context.ts';
import { AccentColorPicker } from './AccentColorPicker.tsx';
import { FONT_CHOICES, FONT_SIZES, SPACING_CHOICES } from './theme-options.ts';

/** Template and theme. Every change is a command, so it can be undone like an edit. */
export function DesignPanel() {
  const { document, title, execute } = useEditor();
  const { layout, theme } = document;
  const layoutGroup = useId();
  const updateTheme = (changes: Partial<Theme>) => {
    execute(UpdateThemeCommand.create(document, { changes }));
  };

  return (
    <div className="flex flex-col gap-6">
      <h2 className="font-serif text-2xl">Design</h2>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1.5 font-medium">Template</legend>
        {LAYOUT_OPTIONS.map((option) => (
          <LayoutCard
            key={option.id}
            layout={option}
            title={title}
            input={{
              name: layoutGroup,
              checked: layout.id === option.id,
              onChange: () => {
                execute(SetLayoutCommand.create(document, option.id));
              },
            }}
          />
        ))}
      </fieldset>
      <ChoiceGroup
        legend="Font"
        choices={FONT_CHOICES}
        value={theme.fontFamily}
        onChange={(fontFamily) => {
          updateTheme({ fontFamily });
        }}
      />
      <Field label="Font size">
        {(control) => (
          <select
            {...control}
            value={theme.baseFontSize}
            onChange={(event) => {
              updateTheme({ baseFontSize: Number(event.target.value) });
            }}
            className={`${CONTROL_CLASSES} h-9`}
          >
            {FONT_SIZES.map((size) => (
              <option key={size} value={size}>
                {size} pt
              </option>
            ))}
          </select>
        )}
      </Field>
      <ChoiceGroup
        legend="Spacing"
        choices={SPACING_CHOICES}
        value={theme.spacing}
        onChange={(spacing) => {
          updateTheme({ spacing });
        }}
      />
      <AccentColorPicker
        value={theme.accentColor}
        onChange={(accentColor) => {
          updateTheme({ accentColor });
        }}
      />
    </div>
  );
}
