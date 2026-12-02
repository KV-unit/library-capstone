// A quick end-to-end check of a running API (local or live). It does what a real patron and librarian do:
// reviews, a borrow request, approval, the overdue list, the summary, and the security rules.
//
//   node scripts/smoke.mjs                                  (checks http://localhost:3000)
//   node scripts/smoke.mjs https://your-api.onrender.com    (checks the live API)
//   node scripts/smoke.mjs https://your-api.onrender.com --origin https://your-client.vercel.app
//
// It registers one throw-away patron (smoke-<time>@example.com) and borrows and returns one book.
// It needs the sample librarian from the seed (librarian@example.com, password Password123!),
// or set LIBRARIAN_EMAIL and LIBRARIAN_PASSWORD.

const args = process.argv.slice(2);
const originIndex = args.indexOf('--origin');
const clientOrigin = originIndex >= 0 ? args[originIndex + 1] : '';
const originValueIndex = originIndex >= 0 ? originIndex + 1 : -1;
const base = (args.find((a, i) => !a.startsWith('--') && i !== originValueIndex) ?? 'http://localhost:3000').replace(/\/+$/, '');
const librarian = {
  email: process.env.LIBRARIAN_EMAIL ?? 'librarian@example.com',
  password: process.env.LIBRARIAN_PASSWORD ?? 'Password123!',
};

let passed = 0;
let failed = 0;

async function call(method, path, { token, body, headers } = {}) {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { status: response.status, data, headers: response.headers };
}

async function step(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}\n       ${error.message}`);
  }
}

function expect(actual, expected, what) {
  if (actual !== expected) throw new Error(`${what}: expected ${expected}, got ${actual}`);
}

async function main() {
  console.log(`Checking ${base}`);
  // The first request can take up to a minute on a free host that was asleep.
  const warm = await call('GET', '/health').catch(() => null);
  if (!warm) {
    console.log('  FAIL the API did not answer. Is it running, and is the address right?');
    process.exit(1);
  }

  let bookId;
  let patron = { token: '' };
  let lib = { token: '' };
  let reviewId;
  let requestId;
  const email = `smoke-${Date.now()}@example.com`;
  const password = 'Password123!';

  await step('GET /health answers ok and the database is reachable', async () => {
    const r = await call('GET', '/health');
    expect(r.status, 200, 'status');
    expect(r.data.status, 'ok', 'body.status');
  });

  await step('security headers are on (helmet)', async () => {
    const r = await call('GET', '/health');
    expect(r.headers.get('x-content-type-options'), 'nosniff', 'x-content-type-options');
  });

  if (clientOrigin) {
    await step(`CORS allows ${clientOrigin} and refuses another website`, async () => {
      const ok = await call('GET', '/books?limit=1', { headers: { Origin: clientOrigin } });
      expect(ok.headers.get('access-control-allow-origin'), clientOrigin, 'allowed origin');
      const bad = await call('GET', '/books?limit=1', { headers: { Origin: 'https://not-allowed.example' } });
      expect(bad.headers.get('access-control-allow-origin'), null, 'other origin');
    });
  }

  await step('the catalog lists books, and one has a copy to borrow', async () => {
    const r = await call('GET', '/books?limit=50');
    expect(r.status, 200, 'status');
    const available = r.data.data.find((b) => b.availableCopies > 0);
    if (!available) throw new Error('no book with an available copy. Run the seed, or return some books.');
    bookId = available.id;
  });

  await step('a new patron registers and logs in', async () => {
    const reg = await call('POST', '/auth/register', { body: { email, password, name: 'Smoke Test' } });
    expect(reg.status, 201, 'register status');
    const login = await call('POST', '/auth/login', { body: { email, password } });
    expect(login.status, 200, 'login status');
    patron.token = login.data.access_token;
  });

  await step('the librarian logs in', async () => {
    const login = await call('POST', '/auth/login', { body: librarian });
    expect(login.status, 200, 'login status (is the seed loaded?)');
    lib.token = login.data.access_token;
  });

  await step('reviews: a visitor cannot post, a patron can, twice is refused, bad ratings are refused', async () => {
    expect((await call('POST', `/books/${bookId}/reviews`, { body: { rating: 4 } })).status, 401, 'no token');
    const bad = await call('POST', `/books/${bookId}/reviews`, { token: patron.token, body: { rating: 9 } });
    expect(bad.status, 400, 'rating 9');
    if (typeof bad.data.statusCode !== 'number' || !bad.data.message) throw new Error('error body is not { statusCode, message, error }');
    const made = await call('POST', `/books/${bookId}/reviews`, { token: patron.token, body: { rating: 4, comment: 'Smoke test review' } });
    expect(made.status, 201, 'create');
    reviewId = made.data.id;
    expect((await call('POST', `/books/${bookId}/reviews`, { token: patron.token, body: { rating: 5 } })).status, 409, 'second review');
    expect((await call('POST', '/books/999999/reviews', { token: patron.token, body: { rating: 5 } })).status, 404, 'unknown book');
  });

  await step('reviews: the list and the book page show the review and the average', async () => {
    const list = await call('GET', `/books/${bookId}/reviews`);
    expect(list.status, 200, 'list status');
    if (!list.data.items.some((r) => r.id === reviewId)) throw new Error('the new review is not in the list');
    if (typeof list.data.averageRating !== 'number') throw new Error('averageRating should be a number');
    const book = await call('GET', `/books/${bookId}`);
    if (typeof book.data.averageRating !== 'number' || book.data.reviewCount < 1) throw new Error('book page has no averageRating or reviewCount');
  });

  await step('reviews: the author can edit, another patron cannot, a librarian can delete', async () => {
    const edit = await call('PATCH', `/reviews/${reviewId}`, { token: patron.token, body: { rating: 5 } });
    expect(edit.status, 200, 'edit');
    expect(edit.data.rating, 5, 'new rating');
    expect((await call('PATCH', `/reviews/${reviewId}`, { token: lib.token, body: { rating: 1 } })).status, 403, 'librarian edit');
    expect((await call('DELETE', `/reviews/${reviewId}`, { token: lib.token })).status, 200, 'librarian delete');
    expect((await call('GET', `/books/${bookId}/reviews`)).data.items.some((r) => r.id === reviewId), false, 'review still listed');
  });

  await step('summary: a new patron sees all zeros', async () => {
    const r = await call('GET', '/users/me/summary', { token: patron.token });
    expect(r.status, 200, 'status');
    for (const key of ['openRequests', 'borrowedNow', 'overdue', 'totalFines', 'upcomingBookings']) expect(r.data[key], 0, key);
    expect((await call('GET', '/users/me/summary')).status, 401, 'no token');
  });

  await step('borrowing: request, approve, then the summary and the overdue rules', async () => {
    const made = await call('POST', '/borrow-requests', { token: patron.token, body: { bookIds: [bookId] } });
    expect(made.status, 201, 'request');
    requestId = made.data[0].id;
    expect((await call('GET', '/users/me/summary', { token: patron.token })).data.openRequests, 1, 'openRequests');
    expect((await call('PATCH', `/borrow-requests/${requestId}`, { token: patron.token, body: { status: 'APPROVED' } })).status, 403, 'patron approves');
    const approved = await call('PATCH', `/borrow-requests/${requestId}`, { token: lib.token, body: { status: 'APPROVED' } });
    expect(approved.status, 200, 'approve');
    if (!approved.data.dueDate) throw new Error('approved request has no dueDate');
    const summary = (await call('GET', '/users/me/summary', { token: patron.token })).data;
    expect(summary.borrowedNow, 1, 'borrowedNow');
    expect(summary.overdue, 0, 'overdue');
    expect((await call('GET', '/borrow-requests/overdue', { token: patron.token })).status, 403, 'patron overdue list');
    const overdue = await call('GET', '/borrow-requests/overdue', { token: lib.token });
    expect(overdue.status, 200, 'librarian overdue list');
    if (!Array.isArray(overdue.data)) throw new Error('overdue list is not an array');
    if (overdue.data.some((r) => r.id === requestId)) throw new Error('a loan that is not late appears in the overdue list');
  });

  await step('borrowing: return the book, no fine, and the summary clears', async () => {
    const returned = await call('PATCH', `/borrow-requests/${requestId}`, { token: lib.token, body: { status: 'RETURNED' } });
    expect(returned.status, 200, 'return');
    expect(returned.data.fineAmount, 0, 'fineAmount');
    const summary = (await call('GET', '/users/me/summary', { token: patron.token })).data;
    expect(summary.borrowedNow, 0, 'borrowedNow');
    expect(summary.totalFines, 0, 'totalFines');
  });

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main();
