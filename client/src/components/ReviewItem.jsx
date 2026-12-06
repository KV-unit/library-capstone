import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { HttpError, apiRequest, friendlyMessage } from '../lib/api';
import StarRating from './StarRating';

// One review in the list. The author can edit or delete it, and a librarian can delete any review
// (the same rules the API enforces: PATCH /reviews/:id and DELETE /reviews/:id).
export default function ReviewItem({ review, onChanged }) {
  const { token, user, logout } = useAuth();
  const isAuthor = Boolean(user && review.user && review.user.id === user.id);
  const canDelete = isAuthor || Boolean(user && user.role === 'LIBRARIAN');

  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(review.rating);
  const [comment, setComment] = useState(review.comment || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // 401 means the login has expired, so log the user out. Anything else is shown as a message.
  function handleFailure(err) {
    if (err instanceof HttpError && err.status === 401) {
      logout();
      return;
    }
    setError(friendlyMessage(err));
  }

  async function handleSave(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await apiRequest(`/reviews/${review.id}`, {
        method: 'PATCH',
        token,
        body: { rating, comment: comment.trim() },
      });
      setEditing(false);
      onChanged();
    } catch (err) {
      handleFailure(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this review?')) return;
    setError('');
    setBusy(true);
    try {
      await apiRequest(`/reviews/${review.id}`, { method: 'DELETE', token });
      onChanged();
    } catch (err) {
      handleFailure(err);
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <li className="review">
        <form onSubmit={handleSave} noValidate>
          <fieldset className="rating-input">
            <legend>Your rating</legend>
            {[1, 2, 3, 4, 5].map((number) => (
              <label key={number}>
                <input
                  type="radio"
                  name={`rating-${review.id}`}
                  value={number}
                  checked={rating === number}
                  onChange={() => setRating(number)}
                />
                {number} {number === 1 ? 'star' : 'stars'}
              </label>
            ))}
          </fieldset>

          <div className="form-field">
            <label htmlFor={`comment-${review.id}`}>Comment (optional)</label>
            <textarea
              id={`comment-${review.id}`}
              rows="3"
              maxLength="500"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="button" disabled={busy}>
            {busy ? 'Saving...' : 'Save changes'}
          </button>{' '}
          <button
            type="button"
            className="button button--ghost button--small"
            disabled={busy}
            onClick={() => {
              setEditing(false);
              setError('');
            }}
          >
            Cancel
          </button>
        </form>
      </li>
    );
  }

  return (
    <li className="review">
      <div className="review__top">
        <strong>{review.user.name || 'A reader'}</strong>
        <StarRating value={review.rating} />
        <span className="review__date">{new Date(review.createdAt).toLocaleDateString()}</span>
      </div>
      {review.comment && <p>{review.comment}</p>}

      {(isAuthor || canDelete) && (
        <p className="review__actions">
          {isAuthor && (
            <button type="button" className="button button--ghost button--small" disabled={busy} onClick={() => setEditing(true)}>
              Edit
            </button>
          )}{' '}
          {canDelete && (
            <button type="button" className="button button--ghost button--small" disabled={busy} onClick={handleDelete}>
              Delete
            </button>
          )}
        </p>
      )}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}
