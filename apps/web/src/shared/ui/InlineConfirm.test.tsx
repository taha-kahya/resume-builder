import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { InlineConfirm } from './InlineConfirm.tsx';

describe('InlineConfirm', () => {
  it('takes focus on the safe choice, since it replaces the button that opened it', () => {
    render(<InlineConfirm prompt="Delete this entry?" onConfirm={vi.fn()} onCancel={vi.fn()} />);

    expect(screen.getByRole('group', { name: 'Delete this entry?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep' })).toHaveFocus();
  });

  it('confirms or cancels', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<InlineConfirm prompt="Delete?" onConfirm={onConfirm} onCancel={onCancel} />);

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await userEvent.click(screen.getByRole('button', { name: 'Keep' }));

    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
