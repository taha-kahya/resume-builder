import { useId } from 'react';

import { ACCENT_PRESETS } from './theme-options.ts';

interface AccentColorPickerProps {
  value: string;
  onChange: (color: string) => void;
}

/** Preset swatches, plus the system color picker for any other color. */
export function AccentColorPicker({ value, onChange }: AccentColorPickerProps) {
  const name = useId();
  const current = value.toLowerCase();

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 font-medium">Accent color</legend>
      <div className="flex flex-wrap items-center gap-2">
        {ACCENT_PRESETS.map(({ name: colorName, color }) => (
          <label
            key={color}
            title={colorName}
            className="cursor-pointer rounded-full p-0.5 ring-accent has-checked:ring-2 has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={name}
              aria-label={colorName}
              checked={color === current}
              onChange={() => {
                onChange(color);
              }}
              className="sr-only"
            />
            <span
              aria-hidden
              className="block size-7 rounded-full"
              style={{ backgroundColor: color }}
            />
          </label>
        ))}
        <label className="ml-2 flex cursor-pointer items-center gap-2 text-xs text-ink-muted">
          <input
            type="color"
            value={current}
            onChange={(event) => {
              onChange(event.target.value);
            }}
            className="size-7 cursor-pointer rounded-control border border-rule bg-paper"
          />
          Custom color
        </label>
      </div>
    </fieldset>
  );
}
