import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { QueryState, type QueryLike } from './QueryState.tsx';

function renderQuery(query: QueryLike<string>) {
  render(
    <QueryState query={query} loadingLabel="Loading notes…" errorTitle="Couldn't load notes">
      {(data) => <p>{data}</p>}
    </QueryState>,
  );
}

const query = (overrides: Partial<QueryLike<string>>): QueryLike<string> => ({
  data: undefined,
  isError: false,
  refetch: vi.fn(),
  ...overrides,
});

describe('QueryState', () => {
  it('announces what is loading', () => {
    renderQuery(query({}));

    expect(screen.getByRole('status')).toHaveTextContent('Loading notes…');
  });

  it('renders the data once it is there', () => {
    renderQuery(query({ data: 'First note' }));

    expect(screen.getByText('First note')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('offers to try again when loading failed', async () => {
    const refetch = vi.fn();
    renderQuery(query({ isError: true, refetch }));

    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load notes");
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('keeps showing loaded data when a later refetch fails', () => {
    renderQuery(query({ data: 'First note', isError: true }));

    expect(screen.getByText('First note')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
