# API reference

Base address: `http://localhost:3000` locally, or the live address from `docs/DEPLOY-API.md`.
Send the login token as `Authorization: Bearer <token>`. Errors always look like `{ "statusCode": 409, "message": "...", "error": "Conflict" }` (`message` is a list for validation errors).

"Librarian" routes answer 403 to a patron. "Login" routes answer 401 without a valid token.

## Accounts

| Method and path | Who | What it does |
| --- | --- | --- |
| `POST /auth/register` | anyone | Body `{ email, password, name? }`. Creates a PATRON. 409 if the email exists |
| `POST /auth/login` | anyone | Body `{ email, password }`. Answers `{ access_token, user }`. 5 tries a minute, then 429 |
| `GET /users/profile` | login | The caller's own profile |
| `GET /users/me/summary` | login | `{ openRequests, borrowedNow, overdue, totalFines, upcomingBookings }` for the dashboard. `totalFines` is the fines already charged plus the fine building up on overdue books today |

## Catalog

| Method and path | Who | What it does |
| --- | --- | --- |
| `GET /genres`, `GET /genres/:id` | anyone | List or read genres |
| `POST /genres`, `PATCH /genres/:id`, `DELETE /genres/:id` | librarian | Manage genres |
| `GET /books?genreId=&search=&page=&limit=` | anyone | `{ data, meta: { total, page, limit, totalPages } }` |
| `GET /books/:id` | anyone | The book with its genre, `availableCopies`, `averageRating` (null until reviewed) and `reviewCount` |
| `POST /books`, `PATCH /books/:id`, `DELETE /books/:id` | librarian | Manage books. A book with borrow requests cannot be deleted (409) |

## Reviews

| Method and path | Who | What it does |
| --- | --- | --- |
| `GET /books/:bookId/reviews?page=&limit=` | anyone | `{ items: [{ id, rating, comment, createdAt, user: { id, name } }], total, averageRating, page, limit }` |
| `POST /books/:bookId/reviews` | login | Body `{ rating: 1-5, comment?: max 500 }`. 201. 409 if this patron already reviewed the book, 404 if there is no such book |
| `PATCH /reviews/:id` | the author | Body `{ rating?, comment? }`. 403 for anyone else |
| `DELETE /reviews/:id` | the author or a librarian | `{ deleted: true, id }` |

## Borrowing

| Method and path | Who | What it does |
| --- | --- | --- |
| `POST /borrow-requests` | login | Body `{ bookIds: [1, 2] }`. One PENDING request per book |
| `GET /borrow-requests/mine` | login | The caller's own requests |
| `GET /borrow-requests?status=PENDING` | librarian | Every request, optionally for one status |
| `GET /borrow-requests/overdue` | librarian | Approved loans past their due date: `{ id, dueDate, daysLate, estimatedFine, user, book }`, oldest first |
| `PATCH /borrow-requests/:id` | librarian | Body `{ status }`: PENDING to APPROVED or REJECTED, APPROVED to RETURNED. Anything else is 409. Approving sets a 14-day due date, returning works out the fine (0.50 a day late) |

## Space booking

| Method and path | Who | What it does |
| --- | --- | --- |
| `GET /spaces` | anyone | The bookable spaces |
| `POST /bookings` | login | Body `{ spaceId, date, startTime, endTime }`. 409 if the slot clashes |
| `GET /bookings` | login | The caller's own bookings |
| `DELETE /bookings/:id` | login | Cancels the caller's own booking |
| `GET /bookings/all?spaceId=&date=` | librarian | Every booking, optionally for one space and day |

## Operations

| Method and path | Who | What it does |
| --- | --- | --- |
| `GET /health` | anyone | `{ status: "ok", time }`, or 503 if the database cannot be reached. Used by the host |
