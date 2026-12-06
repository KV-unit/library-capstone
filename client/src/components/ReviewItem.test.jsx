import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ReviewItem from './ReviewItem';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../lib/api', async () => {
  const actual = await vi.importActual('../lib/api');
  return { ...actual, apiRequest: vi.fn() };
});

const review = {
  id: 7,
  rating: 4,
  comment: 'Clear and well written.',
  createdAt: '2030-01-01T10:00:00.000Z',
  user: { id: 1, name: 'Amani' },
};

function renderItem(onChanged = vi.fn()) {
  render(
    <ul>
      <ReviewItem review={review} onChanged={onChanged} />
    </ul>,
  );
  return onChanged;
}

describe('ReviewItem', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows no buttons to other patrons', () => {
    useAuth.mockReturnValue({ token: 't', user: { id: 2, role: 'PATRON' }, logout: vi.fn() });
    renderItem();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  it('lets a librarian delete but not edit', () => {
    useAuth.mockReturnValue({ token: 't', user: { id: 3, role: 'LIBRARIAN' }, logout: vi.fn() });
    renderItem();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
  });

  it('lets the author edit and sends a PATCH', async () => {
    useAuth.mockReturnValue({ token: 'tok', user: { id: 1, role: 'PATRON' }, logout: vi.fn() });
    apiRequest.mockResolvedValue({});
    const onChanged = renderItem();

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByLabelText('5 stars'));
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(apiRequest).toHaveBeenCalledWith('/reviews/7', {
      method: 'PATCH',
      token: 'tok',
      body: { rating: 5, comment: 'Clear and well written.' },
    });
  });

  it('asks before deleting and sends a DELETE', async () => {
    useAuth.mockReturnValue({ token: 'tok', user: { id: 1, role: 'PATRON' }, logout: vi.fn() });
    apiRequest.mockResolvedValue({ deleted: true, id: 7 });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const onChanged = renderItem();

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(apiRequest).toHaveBeenCalledWith('/reviews/7', { method: 'DELETE', token: 'tok' });
  });

  it('does nothing when the delete is cancelled', () => {
    useAuth.mockReturnValue({ token: 'tok', user: { id: 1, role: 'PATRON' }, logout: vi.fn() });
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderItem();

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(apiRequest).not.toHaveBeenCalled();
  });
});
