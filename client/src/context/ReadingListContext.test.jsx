import { render, screen, act, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { AuthProvider } from './AuthContext';
import {
  ReadingListProvider,
  useReadingList,
  STORAGE_KEY,
} from './ReadingListContext';

const bookA = {
  id: 1,
  title: 'Things Fall Apart',
  author: 'Chinua Achebe',
  genre: { name: 'Fiction' },
};

const bookB = {
  id: 2,
  title: 'The River Between',
  author: 'Ngugi wa Thiong’o',
  genre: { name: 'Literature' },
};

function TestConsumer() {
  const { items, count, hasBook, addBook, removeBook, clearList } =
    useReadingList();

  return (
    <div>
      <p data-testid="count">{count}</p>
      <p data-testid="items">{items.map((item) => item.title).join(', ')}</p>
      <p data-testid="has-book">{String(hasBook(1))}</p>
      <button onClick={() => addBook(bookA)}>Add A</button>
      <button onClick={() => addBook(bookB)}>Add B</button>
      <button onClick={() => removeBook(1)}>Remove A</button>
      <button onClick={clearList}>Clear</button>
    </div>
  );
}

function renderReadingList() {
  return render(
    <AuthProvider>
      <ReadingListProvider>
        <TestConsumer />
      </ReadingListProvider>
    </AuthProvider>,
  );
}

describe('ReadingListContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts with an empty reading list', () => {
    renderReadingList();

    expect(screen.getByTestId('count')).toHaveTextContent('0');
    expect(screen.getByTestId('items')).toBeEmptyDOMElement();
  });

  it('adds a book and saves it to localStorage', async () => {
    renderReadingList();

    act(() => screen.getByText('Add A').click());

    expect(screen.getByTestId('count')).toHaveTextContent('1');
    expect(screen.getByTestId('items')).toHaveTextContent('Things Fall Apart');

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      expect(saved).toHaveLength(1);
      expect(saved[0].genre).toBe('Fiction');
    });
  });

  it('does not add duplicate books', () => {
    renderReadingList();

    act(() => {
      screen.getByText('Add A').click();
      screen.getByText('Add A').click();
    });

    expect(screen.getByTestId('count')).toHaveTextContent('1');
  });

  it('removes a book from the reading list', () => {
    renderReadingList();

    act(() => screen.getByText('Add A').click());
    act(() => screen.getByText('Remove A').click());

    expect(screen.getByTestId('count')).toHaveTextContent('0');
    expect(screen.getByTestId('has-book')).toHaveTextContent('false');
  });

  it('clears all books from the reading list', () => {
    renderReadingList();

    act(() => {
      screen.getByText('Add A').click();
      screen.getByText('Add B').click();
    });

    act(() => screen.getByText('Clear').click());

    expect(screen.getByTestId('count')).toHaveTextContent('0');
  });

  it('restores saved books when the provider loads', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        {
          id: 1,
          title: 'Things Fall Apart',
          author: 'Chinua Achebe',
          genre: 'Fiction',
        },
      ]),
    );

    renderReadingList();

    expect(screen.getByTestId('count')).toHaveTextContent('1');
    expect(screen.getByTestId('items')).toHaveTextContent('Things Fall Apart');
  });
});
