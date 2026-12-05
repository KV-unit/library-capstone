import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminBooksPage from './AdminBooksPage';
import { HttpError, apiRequest } from '../lib/api';
import { useApiData } from '../lib/useApiData';

// The page talks to the API through these two helpers, so we replace them with fakes.
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ token: 'test-token' }),
}));
vi.mock('../lib/useApiData', () => ({ useApiData: vi.fn() }));
vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, apiRequest: vi.fn() };
});

const reloadBooks = vi.fn();

const sampleBook = {
  id: 7,
  title: 'Dune',
  author: 'Frank Herbert',
  isbn: '9780441013593',
  description: 'A desert planet.',
  publishedYear: 1965,
  totalCopies: 5,
  availableCopies: 1, // 4 copies are borrowed
  genreId: 1,
  genre: { id: 1, name: 'Fiction' },
};

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminBooksPage />
    </MemoryRouter>,
  );
}

describe('AdminBooksPage', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn(); // the page scrolls to the form when you press Edit
    reloadBooks.mockReset();
    apiRequest.mockReset();
    apiRequest.mockResolvedValue({});
    useApiData.mockImplementation((path) => {
      if (path.startsWith('/genres')) {
        return { status: 'success', data: [{ id: 1, name: 'Fiction' }], reload: vi.fn() };
      }
      return {
        status: 'success',
        data: { data: [sampleBook], meta: { total: 1, page: 1, limit: 100, totalPages: 1 } },
        reload: reloadBooks,
      };
    });
  });

  it('shows messages and sends nothing when the form is empty', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Add book' }));

    expect(screen.getByText('Enter a title.')).toBeInTheDocument();
    expect(screen.getByText('Enter an author.')).toBeInTheDocument();
    expect(screen.getByText('Choose a genre.')).toBeInTheDocument();
    expect(apiRequest).not.toHaveBeenCalled();
  });

  it('sends a POST with real numbers and reloads the list', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('Title'), 'Emma');
    await user.type(screen.getByLabelText('Author'), 'Jane Austen');
    await user.type(screen.getByLabelText('ISBN'), '9780306406157');
    await user.selectOptions(screen.getByLabelText('Genre'), '1');
    await user.click(screen.getByRole('button', { name: 'Add book' }));

    expect(apiRequest).toHaveBeenCalledWith(
      '/books',
      expect.objectContaining({
        method: 'POST',
        token: 'test-token',
        body: { title: 'Emma', author: 'Jane Austen', isbn: '9780306406157', totalCopies: 1, genreId: 1 },
      }),
    );
    expect(reloadBooks).toHaveBeenCalled();
    expect(await screen.findByText('Book added.')).toBeInTheDocument();
  });

  it('shows the message the server sends back', async () => {
    const user = userEvent.setup();
    apiRequest.mockRejectedValue(new HttpError('A book with that ISBN, or that title and author, already exists', 409));
    renderPage();

    await user.type(screen.getByLabelText('Title'), 'Emma');
    await user.type(screen.getByLabelText('Author'), 'Jane Austen');
    await user.type(screen.getByLabelText('ISBN'), '9780306406157');
    await user.selectOptions(screen.getByLabelText('Genre'), '1');
    await user.click(screen.getByRole('button', { name: 'Add book' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('already exists');
  });

  it('sends null for a description or year that was cleared while editing', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await user.clear(screen.getByLabelText('Description (optional)'));
    await user.clear(screen.getByLabelText('Published year (optional)'));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(apiRequest).toHaveBeenCalledWith(
      '/books/7',
      expect.objectContaining({
        method: 'PATCH',
        body: expect.objectContaining({ description: null, publishedYear: null }),
      }),
    );
  });

  it('does not allow total copies below the copies that are borrowed', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const copies = screen.getByLabelText('Total copies');
    await user.clear(copies);
    await user.type(copies, '3');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(screen.getByText(/4 copies are currently borrowed/)).toBeInTheDocument();
    expect(apiRequest).not.toHaveBeenCalled();
  });

  it('allows total copies down to exactly the borrowed copies', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const copies = screen.getByLabelText('Total copies');
    await user.clear(copies);
    await user.type(copies, '4');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(apiRequest).toHaveBeenCalledWith(
      '/books/7',
      expect.objectContaining({ method: 'PATCH', body: expect.objectContaining({ totalCopies: 4 }) }),
    );
  });

  it('asks before deleting a book', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByText('Delete this book?')).toBeInTheDocument();
    expect(apiRequest).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(apiRequest).toHaveBeenCalledWith('/books/7', expect.objectContaining({ method: 'DELETE', token: 'test-token' }));
  });
});
