# Team plan - Library Management System capstone

Team: **Forbes** (lead, backend, deployment), **Pravien** (frontend), **Morris** (quality, data, documentation).
Deadline: ____________ (fill in once the instructor confirms it).

This plan is based on what the project already has after week 5: the NestJS + Prisma + PostgreSQL API (auth, genres, books, spaces, bookings, borrow requests, fines, librarian-only routes) and the React client (catalog, search, reading list, login, space booking, my requests, admin pages). If the capstone brief asks for something that is not listed here, tell Forbes and it will be added as a task.

## 1. How we work

- **One owner per area, so we do not edit the same files.** Forbes owns `api/src` (except test files) and `api/prisma`. Pravien owns `client/src`. Morris owns test files, `docs/`, `.github/`, `api/prisma/seed.ts` and the Postman collection. If you must touch someone else's area, say so in the pull request.
- **Database changes go through Forbes only.** Two migrations created at the same time break each other. Need a new column? Open an issue and tag Forbes.
- **Branches.** Never commit to `main`. Start from the latest `main`: `git checkout main`, `git pull`, `git checkout -b feat/F2-reviews-api`. Branch name = `feat/` + task id + short name.
- **Small pull requests.** One task (or part of one) per pull request. Fill in the pull request template.
- **Reviews.** Pravien's work is reviewed by Morris, Morris's by Forbes, Forbes's by Pravien. Merge with "Squash and merge" after one approval and green checks.
- **Commit messages.** `feat: add reviews endpoint`, `fix: ...`, `test: ...`, `docs: ...`.
- **Secrets.** Never commit `.env`. Each person uses their own free Supabase database (see CONTRIBUTING.md). Share keys privately, never in issues or chat screenshots.
- **Daily check-in.** Post one line in the group chat: done yesterday, doing today, blocked on.

## 2. Agreed API contracts (so the frontend and tests can start before the backend is finished)

**Reviews** (task F2)

- `POST /books/:bookId/reviews` (logged in). Body `{ "rating": 1-5, "comment": "optional, max 500 chars" }`. Answers 201 with the review, 400 invalid, 404 no such book, 409 already reviewed by this user.
- `GET /books/:bookId/reviews?page=1&limit=10` answers `{ "items": [{ "id", "rating", "comment", "createdAt", "user": { "id", "name" } }], "total": 0, "averageRating": null }`.
- `PATCH /reviews/:id` (author only) and `DELETE /reviews/:id` (author or LIBRARIAN).
- `GET /books/:id` also returns `averageRating` (number or null) and `reviewCount`.

**Patron summary** (task F3)

- `GET /users/me/summary` (logged in) answers `{ "openRequests": 0, "borrowedNow": 0, "overdue": 0, "totalFines": 0, "upcomingBookings": 0 }`.

**Overdue list** (task F3)

- `GET /borrow-requests/overdue` (LIBRARIAN only) answers an array of approved requests past their due date: `{ id, dueDate, daysLate, estimatedFine, user: { id, name, email }, book: { id, title } }`.

Until the real endpoints are merged, Pravien and Morris build against these shapes with mock data.

## 3. Tasks

Each task is also a line in `docs/tasks.csv` (and a GitHub issue if Forbes created them). "Done" means: works locally, tests added or updated, pull request reviewed and merged, README or docs updated if behaviour changed.

### Forbes - lead, backend, deployment

| ID | Task | Done when |
| --- | --- | --- |
| F1 | **Gap check (day 1).** Read the capstone brief line by line against the project. List anything missing as GitHub issues and assign it. | Every brief requirement is either marked done or has an issue with an owner. |
| F2 | **Reviews API** to the contract above, including the average rating on a book. The `Review` model already exists in the schema. | All endpoints work, one review per user per book, a patron cannot edit another patron's review. |
| F3 | **Summary and overdue endpoints** to the contract above. Reuse `calculateFine`. | A patron sees only their own numbers. A patron calling the overdue list gets 403. |
| F4 | **API hardening.** `ValidationPipe` with `whitelist` (unknown fields are stripped), `helmet`, login rate limit with `@nestjs/throttler` (already in place), CORS origins from the `CORS_ORIGINS` variable, one consistent error shape, `/health`. | Security headers are on, 6 quick wrong logins get 429, only the listed websites pass CORS, errors always look like `{ statusCode, message, error }`. |
| F5 | **Deploy the API** (Render or Railway), run `prisma migrate deploy` on release, write the env variable table. | The live URL answers `GET /books`, and the env table is in the README. |
| F6 | **Integration owner.** Merge pull requests, keep `main` green, run the full flow on the live site (register, request, approve, return, fine), tag `v1.0`. | `main` builds and tests pass, the live flow works, tag created. |

### Pravien - frontend

| ID | Task | Done when |
| --- | --- | --- |
| P1 | **Reviews on the book page.** Star rating, review form for logged-in users, list of reviews, average rating. Use mock data until F2 is merged. | A patron can add a review, sees errors from the server in plain words, one review per book is enforced in the UI. |
| P2 | **Patron dashboard** at `/dashboard` using the summary contract: open requests, borrowed now, overdue, total fines, upcoming bookings, with links to My requests and Book a space. | Works for a new patron (all zeros, friendly empty state) and a busy one. |
| P3 | **Librarian dashboard** at `/admin` using the overdue contract: counts of pending requests and overdue loans, the overdue table, links to the admin pages. Librarian only. | A patron opening `/admin` sees "Not allowed". |
| P4 | **Catalog management for librarians.** Forms to add, edit and delete books and genres with validation and server error messages. Check first what already exists and finish the rest. | A librarian can manage the catalog without using Postman. |
| P5 | **Polish pass on every page.** Loading, empty and error states, mobile layout (phone width, no sideways scrolling), form labels, keyboard focus, readable contrast. | Each page checked at phone width and with keyboard only. |
| P6 | **Deploy the client** on Vercel with `VITE_API_URL`, add `vercel.json` with the single-page-app rewrite, test login on the live site. | The live site loads, deep links such as `/books/3` refresh without a 404. |

### Morris - quality, data and documentation

| ID | Task | Done when |
| --- | --- | --- |
| M1 | **API unit tests** for auth, books, genres and (after F2) reviews, in the same style as the existing `*.spec.ts` files. | `npm run test:cov` in `api` passes with at least 70 percent coverage on services. |
| M2 | **Postman and Newman.** Add the new endpoints (reviews, summary, overdue) to `docs/postman_collection.json` and add `npm run test:api` that runs it with Newman against a running API. | The collection runs green from a fresh seed. |
| M3 | **Client tests** with Vitest and Testing Library: `ProtectedRoute`, the reading list context, login and register forms, `StatusPill`. | `npm test` in `client` passes. |
| M4 | **Richer seed data.** At least 30 books, 8 genres, 4 spaces and 6 demo users (one librarian), safe to run twice. List the demo logins in the README. | `npx prisma db seed` twice gives the same result with no errors. |
| M5 | **Continuous integration.** A GitHub Actions workflow that installs, builds and tests `api` and `client` on every pull request, plus a status badge in the README. | A pull request shows green or red checks. |
| M6 | **Documentation and demo.** Final README (setup, env table, architecture and ER diagrams), Swagger at `/docs` with `@nestjs/swagger`, a short user guide with screenshots, a 5-minute demo script and slides. | A stranger can set the project up from the README alone. |

## 4. Order of work

1. **Day 1, everyone:** clone, set up your own database, run the API and client, read this file. Forbes finishes F1 and posts the issue list.
2. **First stretch:** F2 and F3 (so the contracts become real), P1 to P4 against the mock data, M1 and M3 (tests for what already exists), M4 and M5.
3. **Second stretch:** connect the client to the real endpoints, M1 and M2 for reviews, F4, P5.
4. **Final stretch:** F5, P6 (deployment), M6 (documentation and demo), F6 (full run on the live site), tag `v1.0`.

## 5. If someone is stuck or falls behind

Say so in the group chat the same day. Tasks can be moved: the end-of-list tasks in each section (F6, P6, M6) are the first to share, and F1 decides what is essential if time runs short.
