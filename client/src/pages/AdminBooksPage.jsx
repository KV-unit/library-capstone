import { useState } from 'react';
import AdminTabs from '../components/AdminTabs';
import { useAuth } from '../context/AuthContext';
import { apiRequest, friendlyMessage } from '../lib/api';
import { useApiData } from '../lib/useApiData';
import './AdminCatalog.css';

// An empty form. We keep every field as text, and turn the numbers into real numbers when we send them.
const EMPTY_FORM = {
  title: '',
  author: '',
  isbn: '',
  totalCopies: '1',
  genreId: '',
  publishedYear: '',
  description: '',
};

// Checks the form before anything is sent. Returns an object like { title: 'Enter a title.' }.
// The server checks everything again, so this is only to give a fast answer.
function checkForm(form, borrowed) {
  const errors = {};
  if (!form.title.trim()) errors.title = 'Enter a title.';
  if (!form.author.trim()) errors.author = 'Enter an author.';
  if (!form.isbn.trim()) errors.isbn = 'Enter an ISBN.';

  const copies = Number(form.totalCopies);
  if (!Number.isInteger(copies) || copies < 1 || copies > 1000) {
    errors.totalCopies = 'Copies must be a whole number from 1 to 1000.';
  } else if (copies < borrowed) {
    // Copies that are out on loan right now cannot be removed from the total.
    errors.totalCopies = `${borrowed} ${borrowed === 1 ? 'copy is' : 'copies are'} currently borrowed, so total copies cannot be below ${borrowed}.`;
  }
  if (!form.genreId) errors.genreId = 'Choose a genre.';

  if (form.publishedYear !== '') {
    const year = Number(form.publishedYear);
    if (!Number.isInteger(year) || year < 0 || year > 2100) {
      errors.publishedYear = 'Year must be a whole number from 0 to 2100.';
    }
  }
  if (form.description.length > 2000) errors.description = 'Keep the description under 2000 characters.';
  return errors;
}

// Admin page (librarians only): add, edit and delete books.
export default function AdminBooksPage() {
  const { token } = useAuth();
  const books = useApiData('/books?limit=100');
  const genres = useApiData('/genres');

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null); // null means we are adding a new book
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const [confirmId, setConfirmId] = useState(null); // the book that is waiting for "Yes, delete"
  const [busyId, setBusyId] = useState(null);
  const [rowErrors, setRowErrors] = useState({});

  // How many copies of the book being edited are out on loan right now. The total cannot go below this.
  const editingBook = editingId && books.status === 'success' ? books.data.data.find((book) => book.id === editingId) : null;
  const borrowed = editingBook ? editingBook.totalCopies - editingBook.availableCopies : 0;

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function startEdit(book) {
    setEditingId(book.id);
    setForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      totalCopies: String(book.totalCopies),
      genreId: String(book.genreId),
      publishedYear: book.publishedYear == null ? '' : String(book.publishedYear),
      description: book.description || '',
    });
    setErrors({});
    setFormError('');
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    setNotice('');
    setFormError('');

    const found = checkForm(form, borrowed);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // Build the body the API expects. Empty optional fields are left out.
    const body = {
      title: form.title.trim(),
      author: form.author.trim(),
      isbn: form.isbn.trim(),
      totalCopies: Number(form.totalCopies),
      genreId: Number(form.genreId),
    };
    // When editing, an empty optional field is sent as null so the saved value is removed.
    // (Leaving it out of the request would keep the old value.)
    const isEditing = Boolean(editingId);
    if (form.publishedYear !== '') body.publishedYear = Number(form.publishedYear);
    else if (isEditing) body.publishedYear = null;
    if (form.description.trim()) body.description = form.description.trim();
    else if (isEditing) body.description = null;

    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/books/${editingId}`, { method: 'PATCH', token, body });
        setNotice('Book updated.');
      } else {
        await apiRequest('/books', { method: 'POST', token, body });
        setNotice('Book added.');
      }
      resetForm();
      books.reload();
    } catch (err) {
      // For example "A book with that ISBN, or that title and author, already exists".
      setFormError(friendlyMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function deleteBook(book) {
    setBusyId(book.id);
    setRowErrors((current) => ({ ...current, [book.id]: '' }));
    try {
      await apiRequest(`/books/${book.id}`, { method: 'DELETE', token });
      setConfirmId(null);
      setNotice(`"${book.title}" was deleted.`);
      if (editingId === book.id) resetForm();
      books.reload();
    } catch (err) {
      // For example "That book has borrow requests and cannot be deleted".
      setRowErrors((current) => ({ ...current, [book.id]: friendlyMessage(err) }));
      setConfirmId(null);
    } finally {
      setBusyId(null);
    }
  }

  const genreList = genres.status === 'success' ? genres.data : [];

  return (
    <section>
      <h1>Admin</h1>
      <AdminTabs current="books" />

      <form className="admin-form" onSubmit={handleSubmit} noValidate>
        <h2>{editingId ? 'Edit book' : 'Add a book'}</h2>

        <div className="form-field">
          <label htmlFor="book-title">Title</label>
          <input id="book-title" name="title" type="text" value={form.title} onChange={handleChange} aria-invalid={Boolean(errors.title)} />
          {errors.title && <p className="field-error">{errors.title}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="book-author">Author</label>
          <input id="book-author" name="author" type="text" value={form.author} onChange={handleChange} aria-invalid={Boolean(errors.author)} />
          {errors.author && <p className="field-error">{errors.author}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="book-isbn">ISBN</label>
          <input id="book-isbn" name="isbn" type="text" value={form.isbn} onChange={handleChange} aria-invalid={Boolean(errors.isbn)} />
          {errors.isbn && <p className="field-error">{errors.isbn}</p>}
        </div>

        <div className="admin-form__row">
          <div className="form-field">
            <label htmlFor="book-genre">Genre</label>
            <select id="book-genre" name="genreId" value={form.genreId} onChange={handleChange} aria-invalid={Boolean(errors.genreId)}>
              <option value="">Choose a genre</option>
              {genreList.map((genre) => (
                <option key={genre.id} value={genre.id}>
                  {genre.name}
                </option>
              ))}
            </select>
            {errors.genreId && <p className="field-error">{errors.genreId}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="book-copies">Total copies</label>
            <input
              id="book-copies"
              name="totalCopies"
              type="number"
              min={Math.max(1, borrowed)}
              max="1000"
              value={form.totalCopies}
              onChange={handleChange}
              aria-invalid={Boolean(errors.totalCopies)}
            />
            {errors.totalCopies && <p className="field-error">{errors.totalCopies}</p>}
            {borrowed > 0 && !errors.totalCopies && (
              <p className="field__hint">Currently borrowed: {borrowed}. The total cannot be lower than this.</p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="book-year">Published year (optional)</label>
            <input
              id="book-year"
              name="publishedYear"
              type="number"
              min="0"
              max="2100"
              value={form.publishedYear}
              onChange={handleChange}
              aria-invalid={Boolean(errors.publishedYear)}
            />
            {errors.publishedYear && <p className="field-error">{errors.publishedYear}</p>}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="book-description">Description (optional)</label>
          <textarea id="book-description" name="description" rows="3" value={form.description} onChange={handleChange} aria-invalid={Boolean(errors.description)} />
          {errors.description && <p className="field-error">{errors.description}</p>}
        </div>

        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}

        <div className="admin-form__buttons">
          <button type="submit" className="button" disabled={saving}>
            {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add book'}
          </button>
          {editingId && (
            <button type="button" className="button button--ghost" onClick={resetForm}>
              Cancel edit
            </button>
          )}
        </div>
      </form>

      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}

      {books.status === 'loading' && (
        <p className="lead" role="status">
          Loading books...
        </p>
      )}

      {books.status === 'error' && (
        <div className="state state--error" role="alert">
          <h2>Something went wrong</h2>
          <p>{books.error}</p>
          <button type="button" className="button" onClick={books.reload}>
            Try again
          </button>
        </div>
      )}

      {books.status === 'success' && books.data.data.length === 0 && (
        <div className="state">
          <h2>No books yet</h2>
          <p>Use the form above to add the first one.</p>
        </div>
      )}

      {books.status === 'success' && books.data.data.length > 0 && (
        <>
          <p className="result-count">
            {books.data.meta.total} {books.data.meta.total === 1 ? 'book' : 'books'}
            {books.data.meta.total > books.data.data.length && ` (showing the first ${books.data.data.length})`}
          </p>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Genre</th>
                  <th>ISBN</th>
                  <th className="num">Copies</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {books.data.data.map((book) => (
                  <tr key={book.id}>
                    <td>
                      {book.title}
                      <div className="muted">{book.author}</div>
                    </td>
                    <td>{book.genre ? book.genre.name : '-'}</td>
                    <td>{book.isbn}</td>
                    <td className="num">
                      {book.availableCopies} / {book.totalCopies}
                    </td>
                    <td>
                      {confirmId === book.id ? (
                        <div className="confirm-delete">
                          <span>Delete this book?</span>
                          <button type="button" className="button button--small button--danger" disabled={busyId === book.id} onClick={() => deleteBook(book)}>
                            Yes, delete
                          </button>
                          <button type="button" className="button button--small button--ghost" onClick={() => setConfirmId(null)}>
                            No
                          </button>
                        </div>
                      ) : (
                        <div className="row-actions">
                          <button type="button" className="button button--small" onClick={() => startEdit(book)}>
                            Edit
                          </button>
                          <button type="button" className="button button--small button--ghost" onClick={() => setConfirmId(book.id)}>
                            Delete
                          </button>
                        </div>
                      )}
                      {rowErrors[book.id] && (
                        <p className="field-error" role="alert">
                          {rowErrors[book.id]}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
