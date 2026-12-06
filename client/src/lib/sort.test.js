import { describe, it, expect } from 'vitest';
import { sortBooks } from './sort';

const books = [
  { id: 1, title: 'Things Fall Apart', author: 'Achebe' },
  { id: 2, title: 'Animal Farm', author: 'Orwell' },
  { id: 3, title: 'Dune', author: 'Herbert' },
];

describe('sortBooks', () => {
  it('sorts books by title', () => {
    expect(sortBooks(books, 'title').map(b => b.title))
      .toEqual(['Animal Farm', 'Dune', 'Things Fall Apart']);
  });

  it('sorts books by author', () => {
    expect(sortBooks(books, 'author').map(b => b.author))
      .toEqual(['Achebe', 'Herbert', 'Orwell']);
  });

  it('does not mutate the original array', () => {
    const original = [...books];
    sortBooks(books, 'title');
    expect(books).toEqual(original);
  });

  it('defaults to title sorting for unknown sort options', () => {
    expect(sortBooks(books, 'unknown')[0].title).toBe('Animal Farm');
  });

  it('sorts without case sensitivity', () => {
    const data = [
      { title: 'banana', author: 'A' },
      { title: 'Apple', author: 'B' },
    ];
    expect(sortBooks(data, 'title')[0].title).toBe('Apple');
  });
});
