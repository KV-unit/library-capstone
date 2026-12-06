import { Link } from 'react-router-dom';
import { formatDate, formatMoney } from '../lib/format';
import { useApiData } from '../lib/useApiData';
import './AdminDashboardPage.css';

// The librarian dashboard at /admin. Only librarians can open it (the route is wrapped in ProtectedRoute).
// It loads two lists from the API: the pending borrow requests and the overdue loans.
export default function AdminDashboardPage() {
  const pending = useApiData('/borrow-requests?status=PENDING');
  const overdue = useApiData('/borrow-requests/overdue');

  const bothLoaded = pending.status === 'success' && overdue.status === 'success';
  const hasError = pending.status === 'error' || overdue.status === 'error';

  // Add up the estimated fines of all the overdue loans.
  const totalFines = bothLoaded ? overdue.data.reduce((sum, loan) => sum + Number(loan.estimatedFine || 0), 0) : 0;

  function reloadAll() {
    pending.reload();
    overdue.reload();
  }

  return (
    <section>
      <h1>Librarian dashboard</h1>

      <div className="admin-links">
        <Link to="/admin/borrow-requests" className="button">
          Borrow requests
        </Link>
        <Link to="/admin/bookings" className="button button--ghost">
          Space bookings
        </Link>
        <Link to="/admin/books" className="button button--ghost">
          Books
        </Link>
        <Link to="/admin/genres" className="button button--ghost">
          Genres
        </Link>
      </div>

      {hasError && (
        <div className="state state--error" role="alert">
          <h2>Something went wrong</h2>
          <p>{pending.error || overdue.error}</p>
          <button type="button" className="button" onClick={reloadAll}>
            Try again
          </button>
        </div>
      )}

      {!hasError && !bothLoaded && (
        <p className="lead" role="status">
          Loading the numbers...
        </p>
      )}

      {bothLoaded && (
        <>
          <div className="admin-cards">
            <div className={pending.data.length > 0 ? 'admin-card admin-card--warn' : 'admin-card'}>
              <div className="admin-card__label">Pending requests</div>
              <div className="admin-card__value">{pending.data.length}</div>
              <div className="admin-card__hint">Waiting for your answer</div>
            </div>
            <div className={overdue.data.length > 0 ? 'admin-card admin-card--warn' : 'admin-card'}>
              <div className="admin-card__label">Overdue loans</div>
              <div className="admin-card__value">{overdue.data.length}</div>
              <div className="admin-card__hint">Past their due date</div>
            </div>
            <div className={totalFines > 0 ? 'admin-card admin-card--warn' : 'admin-card'}>
              <div className="admin-card__label">Estimated fines</div>
              <div className="admin-card__value">{formatMoney(totalFines)}</div>
              <div className="admin-card__hint">If all were returned today</div>
            </div>
          </div>

          <h2 className="admin-section-title">Overdue loans</h2>

          {overdue.data.length === 0 ? (
            <div className="state">
              <h3>No overdue loans</h3>
              <p>Every borrowed book is back on time.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Patron</th>
                    <th>Book</th>
                    <th>Due</th>
                    <th className="num">Days late</th>
                    <th className="num">Estimated fine</th>
                  </tr>
                </thead>
                <tbody>
                  {overdue.data.map((loan) => (
                    <tr key={loan.id}>
                      <td>
                        {loan.user.name || loan.user.email}
                        {loan.user.name && <div className="muted">{loan.user.email}</div>}
                      </td>
                      <td>
                        {loan.book.title}
                        <div className="muted">{loan.book.author}</div>
                      </td>
                      <td>{formatDate(loan.dueDate)}</td>
                      <td className="num">{loan.daysLate}</td>
                      <td className="num">{formatMoney(loan.estimatedFine)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}