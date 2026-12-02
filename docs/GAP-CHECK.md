# Gap check (task F1)

Purpose: make sure nothing in the capstone brief is missing before we spend time polishing.

**How to use it.** Open the capstone brief next to this file. For every requirement in the brief, add a row to section 2 and fill in the status. Anything that is not "Done" becomes a GitHub issue with an owner. Then delete this sentence and commit.

Status words: **Done** (works and is tested), **Partly** (exists but incomplete), **Missing**.

## 1. What the project already does (checked against the code, week 5 state, plus the F2 to F6 work)

| Area | What exists | Where |
| --- | --- | --- |
| Accounts | Register, login (JWT, 1 hour), roles PATRON and LIBRARIAN, passwords hashed with bcrypt, login limited to 5 tries a minute | `api/src/auth` |
| Catalog | Genres and books with create, read, update, delete, search by title or author, filter by genre, pagination | `api/src/genres`, `api/src/books` |
| Reviews | Post, list, edit, delete, one per patron per book, average rating on the book page | `api/src/reviews` (F2) |
| Borrowing | Request books from the reading list, librarian approves, rejects or marks returned, 14-day loan, automatic fine of 0.50 a day, copy count kept correct in one transaction | `api/src/borrow-requests` |
| Overdue and summary | Librarian overdue list, patron dashboard numbers | `GET /borrow-requests/overdue`, `GET /users/me/summary` (F3) |
| Space booking | List spaces, book a slot with clash checking, cancel, librarian sees all bookings | `api/src/bookings` |
| Safety | Role checks on the server, validation of every input, one error format, security headers, CORS limited to our website, health check | `api/src/common`, `main.ts` (F4) |
| Client | Catalog and search, book page, reading list, login and register, space booking, my requests, librarian pages for requests and bookings | `client/src` |
| Tests | Unit tests for books, bookings, borrowing, fines, reviews, summary, errors and CORS | `api/src/**/*.spec.ts` |

## 2. Brief requirements (fill in from the brief)

| # | Requirement from the brief | Status | Where it is done, or the issue number | Owner |
| --- | --- | --- | --- | --- |
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

## 3. Things graders often look for (tick them if the brief asks for them)

- [ ] README that lets a stranger set the project up (Morris, M6)
- [ ] Live links for the API and the client (F5, P6)
- [ ] Automated tests that pass (M1, M3, M5)
- [ ] Sample data and demo logins (M4)
- [ ] Every commit message is meaningful and every teammate has commits (see `git shortlog -sn`)
- [ ] No secrets in the repository (`git ls-files | findstr .env` shows only `.env.example`)
- [ ] Features that are not built are listed honestly in the README
