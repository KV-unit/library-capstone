import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, friendlyMessage } from '../lib/api';
import ReviewForm from './ReviewForm';
import StarRating from './StarRating';

// Shows the reviews of one book, and the form to add one.
export default function ReviewSection({ bookId }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'error' | 'success'
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');

    apiRequest(`/books/${bookId}/reviews?limit=10`, { signal: controller.signal })
      .then((result) => {
        setData(result);
        setStatus('success');
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setErrorMessage(friendlyMessage(error));
        setStatus('error');
      });

    // Cancel the request if the book changes before the answer arrives.
    return () => controller.abort();
  }, [bookId, reloadCount]);

  // One review per book: hide the form if this user already has a review in the list.
  const alreadyReviewed = Boolean(user && data && data.items.some((review) => review.user.id === user.id));

  return (
    <section className="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title">Reviews</h2>

      {status === 'loading' && !data && <p role="status">Loading reviews...</p>}

      {status === 'error' && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}

      {data && (
        <>
          {data.total === 0 ? (
            <p className="reviews__empty">No reviews yet. Be the first to review this book.</p>
          ) : (
            <p className="reviews__summary">
              <StarRating value={data.averageRating} /> {data.averageRating} out of 5 ({data.total}{' '}
              {data.total === 1 ? 'review' : 'reviews'})
            </p>
          )}

          {alreadyReviewed ? (
            <p className="reviews__thanks">You have already reviewed this book. Thank you!</p>
          ) : (
            <ReviewForm bookId={bookId} onSubmitted={() => setReloadCount((n) => n + 1)} />
          )}

          <ul className="reviews__list">
            {data.items.map((review) => (
              <li key={review.id} className="review">
                <div className="review__top">
                  <strong>{review.user.name || 'A reader'}</strong>
                  <StarRating value={review.rating} />
                  <span className="review__date">{new Date(review.createdAt).toLocaleDateString()}</span>
                </div>
                {review.comment && <p>{review.comment}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}