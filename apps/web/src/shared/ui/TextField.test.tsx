import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { TextField } from './TextField.tsx';

describe('TextField', () => {
  it('is labelled by its label', async () => {
    render(<TextField label="Email" />);
    const input = screen.getByLabelText('Email');

    await userEvent.type(input, 'taha@example.com');

    expect(input).toHaveValue('taha@example.com');
  });

  it('is described by its help text', () => {
    render(<TextField label="Email" description="We never share it." />);

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('We never share it.');
    expect(screen.getByLabelText('Email')).not.toBeInvalid();
  });

  it('shows the error instead of the help text and is marked invalid', () => {
    render(
      <TextField label="Email" description="We never share it." error="Enter a valid email." />,
    );
    const input = screen.getByLabelText('Email');

    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('Enter a valid email.');
    expect(screen.queryByText('We never share it.')).not.toBeInTheDocument();
  });
});
