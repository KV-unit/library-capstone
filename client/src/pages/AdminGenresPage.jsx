import { useState } from 'react';
import AdminTabs from '../components/AdminTabs';
import { useAuth } from '../context/AuthContext';
import { apiRequest, friendlyMessage } from '../lib/api';
import { useApiData } from '../lib/useApiData';
import './AdminCatalog.css';

const EMPTY_FORM = { name: '', description: '' };

// Admin page (librarians only): add, edit and delete genres.
// The slug is made by the server from the name, so the form does not ask for it.
export default function AdminGenresPage() {
  const { token } = useAuth();
  const genres = useApiData('/genres');

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null); // null means we are adding a new genre
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const [confirmId, setConfirmId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [rowErrors, setRowErrors] = useState({});

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function startEdit(genre) {
    setEditingId(genre.id);
    setForm({ name: genre.name, description: genre.description || '' });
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

    const found = {};
    if (!form.name.trim()) found.name = 'Enter a genre name.';
    if (form.name.length > 100) found.name = 'Keep the name under 100 characters.';
    if (form.description.length > 500) found.description = 'Keep the description under 500 characters.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body = { name: form.name.trim() };
    // When editing, an empty description is sent as null so the saved one is removed.
    if (form.description.trim()) body.description = form.description.trim();
    else if (editingId) body.description = null;

    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/genres/${editingId}`, { method: 'PATCH', token, body });
        setNotice('Genre updated.');
      } else {
        await apiRequest('/genres', { method: 'POST', token, body });
        setNotice('Genre added.');
      }
      resetForm();
      genres.reload();
    } catch (err) {
      // For example "A genre with that name or slug already exists".
      setFormError(friendlyMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function deleteGenre(genre) {
    setBusyId(genre.id);
    setRowErrors((current) => ({ ...current, [genre.id]: '' }));
    try {
      await apiRequest(`/genres/${genre.id}`, { method: 'DELETE', token });
      setConfirmId(null);
      setNotice(`"${genre.name}" was deleted.`);
      if (editingId === genre.id) resetForm();
      genres.reload();
    } catch (err) {
      // For example "This genre still has books. Move or delete them first".
      setRowErrors((current) => ({ ...current, [genre.id]: friendlyMessage(err) }));
      setConfirmId(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <h1>Admin</h1>
      <AdminTabs current="genres" />

      <form className="admin-form" onSubmit={handleSubmit} noValidate>
        <h2>{editingId ? 'Edit genre' : 'Add a genre'}</h2>

        <div className="form-field">
          <label htmlFor="genre-name">Name</label>
          <input id="genre-name" name="name" type="text" value={form.name} onChange={handleChange} aria-invalid={Boolean(errors.name)} />
          {errors.name && <p className="field-error">{errors.name}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="genre-description">Description (optional)</label>
          <textarea id="genre-description" name="description" rows="3" value={form.description} onChange={handleChange} aria-invalid={Boolean(errors.description)} />
          {errors.description && <p className="field-error">{errors.description}</p>}
        </div>

        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}

        <div className="admin-form__buttons">
          <button type="submit" className="button" disabled={saving}>
            {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add genre'}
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

      {genres.status === 'loading' && (
        <p className="lead" role="status">
          Loading genres...
        </p>
      )}

      {genres.status === 'error' && (
        <div className="state state--error" role="alert">
          <h2>Something went wrong</h2>
          <p>{genres.error}</p>
          <button type="button" className="button" onClick={genres.reload}>
            Try again
          </button>
        </div>
      )}

      {genres.status === 'success' && genres.data.length === 0 && (
        <div className="state">
          <h2>No genres yet</h2>
          <p>Use the form above to add the first one.</p>
        </div>
      )}

      {genres.status === 'success' && genres.data.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th className="num">Books</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {genres.data.map((genre) => (
                <tr key={genre.id}>
                  <td>
                    {genre.name}
                    <div className="muted">{genre.slug}</div>
                  </td>
                  <td>{genre.description || '-'}</td>
                  <td className="num">{genre._count ? genre._count.books : 0}</td>
                  <td>
                    {confirmId === genre.id ? (
                      <div className="confirm-delete">
                        <span>Delete this genre?</span>
                        <button type="button" className="button button--small button--danger" disabled={busyId === genre.id} onClick={() => deleteGenre(genre)}>
                          Yes, delete
                        </button>
                        <button type="button" className="button button--small button--ghost" onClick={() => setConfirmId(null)}>
                          No
                        </button>
                      </div>
                    ) : (
                      <div className="row-actions">
                        <button type="button" className="button button--small" onClick={() => startEdit(genre)}>
                          Edit
                        </button>
                        <button type="button" className="button button--small button--ghost" onClick={() => setConfirmId(genre.id)}>
                          Delete
                        </button>
                      </div>
                    )}
                    {rowErrors[genre.id] && (
                      <p className="field-error" role="alert">
                        {rowErrors[genre.id]}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
