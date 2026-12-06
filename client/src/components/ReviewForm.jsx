import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HttpError, apiRequest, friendlyMessage } from '../lib/api';
import StarRating from './StarRating';

// The form to write a review. Only logged-in users can use it.
export default function ReviewForm({ bookId, onSubmitted }) {
  const { token, isLoggedIn, logout } = useAuth();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Visitors who are not logged in just see a link.
  if (!isLoggedIn) {
    return (
      <p>
        <Link to="/login">Log in</Link> to write a review.
      </p>
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    // Check the rating here first, so the visitor gets a quick answer.
    if (rating === 0) {
      setError('Please choose a star rating from 1 to 5.');
      return;
    }

    setSaving(true);
    try {
      await apiRequest(`/books/${bookId}/reviews`, {
        method: 'POST',
        token,
        body: { rating, comment: comment.trim() || undefined },
      });
      setRating(0);
      setComment('');
      onSubmitted(); // tells the page to load the reviews again
    } catch (err) {
      // 401 means the login has expired, so log the user out.
      if (err instanceof HttpError && err.status === 401) {
        logout();
        return;
      }
      // Other errors (like "You have already reviewed this book") come from the server.
      setError(friendlyMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form-card review-form" onSubmit={handleSubmit} noValidate>
      <h3>Write a review</h3>

      <fieldset className="rating-input">
        <legend>Your rating</legend>
        {[1, 2, 3, 4, 5].map((number) => (
          <label key={number}>
            <input
              type="radio"
              name="rating"
              value={number}
              checked={rating === number}
              onChange={() => setRating(number)}
            />
            {number} {number === 1 ? 'star' : 'stars'}
          </label>
        ))}
        {rating > 0 && <StarRating value={rating} />}
      </fieldset>

      <div className="form-field">
        <label htmlFor="review-comment">Comment (optional)</label>
        <textarea
          id="review-comment"
          rows="3"
          maxLength="500"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
        />
        <span className="field__hint">{comment.length} / 500</span>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="button" disabled={saving}>
        {saving ? 'Sending...' : 'Send review'}
      </button>
    </form>
  );
}