import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../lib/format';
import { useApiData } from '../lib/useApiData';
import './DashboardPage.css';

// The boxes on the dashboard. "key" is the name of the number in the API answer.
const CARDS = [
  { key: 'openRequests', label: 'Open requests', hint: 'Waiting for a librarian' },
  { key: 'borrowedNow', label: 'Borrowed now', hint: 'Books you have at the moment' },
  { key: 'overdue', label: 'Overdue', hint: 'Past their due date', warn: true },
  { key: 'totalFines', label: 'Total fines', hint: 'Charged so far', warn: true, money: true },
  { key: 'upcomingBookings', label: 'Upcoming bookings', hint: 'Space bookings from today' },
];

// The patron dashboard at /dashboard. It loads GET /users/me/summary.
export default function DashboardPage() {
  const { user } = useAuth();
  const { status, data, error, reload } = useApiData('/users/me/summary');

  // A new patron has zeros everywhere, so we show a friendly message.
  const allZero = data && CARDS.every((card) => data[card.key] === 0);

  return (
    <section>
      <h1>Welcome, {user.name || user.email}</h1>

      {status === 'loading' && (
        <p className="lead" role="status">
          Loading your numbers...
        </p>
      )}

      {status === 'error' && (
        <div className="state state--error" role="alert">
          <h2>Something went wrong</h2>
          <p>{error}</p>
          <button type="button" className="button" onClick={reload}>
            Try again
          </button>
        </div>
      )}

      {status === 'success' && (
        <>
          {allZero && (
            <p className="lead">
              Nothing here yet. Add a book to your reading list or book a study space to get started.
            </p>
          )}

          <div className="dash-cards">
            {CARDS.map((card) => {
              const value = data[card.key];
              const warn = card.warn && value > 0;
              return (
                <div key={card.key} className={warn ? 'dash-card dash-card--warn' : 'dash-card'}>
                  <div className="dash-card__label">{card.label}</div>
                  <div className="dash-card__value">{card.money ? formatMoney(value) : value}</div>
                  <div className="dash-card__hint">{card.hint}</div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className="dash-links">
        <Link to="/my-requests" className="button">
          My requests
        </Link>
        <Link to="/book-space" className="button button--ghost">
          Book a space
        </Link>
      </div>
    </section>
  );
}