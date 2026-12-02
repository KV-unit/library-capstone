# Release checklist (task F6)

Forbes runs this once everything is merged and both sites are deployed.

## 1. The code

- [ ] `git checkout main` and `git pull`
- [ ] In `api`: `npm test` passes and `npm run build` works
- [ ] In `client`: `npm test` and `npm run build` work (once Morris's M3 is merged)
- [ ] The GitHub checks on the latest `main` commit are green (once M5 is merged)
- [ ] `git ls-files | findstr /i ".env"` lists only `.env.example`

## 2. The live API

Run the smoke test against the live API. The first call can take a minute on a free host that was asleep.

```
cd api
node scripts/smoke.mjs https://YOUR-API.onrender.com --origin https://YOUR-CLIENT.vercel.app
```

- [ ] All steps pass (12 of 12). The test registers a throw-away patron called `smoke-<time>@example.com` and borrows and returns one book.
- [ ] `https://YOUR-API.onrender.com/health` shows `"status":"ok"`

## 3. The live website, by hand

- [ ] Open the client address in a private window
- [ ] Register a new patron, log in, add a book to the reading list, request it
- [ ] Log in as `librarian@example.com`, approve the request, mark it returned
- [ ] Back as the patron: the request shows RETURNED, the dashboard numbers changed
- [ ] Leave a review on a book, then see it on the book page
- [ ] Book a study space for tomorrow, see it in My bookings, cancel it
- [ ] Open a book page address directly (for example `/books/3`) and refresh: no 404
- [ ] Look at the phone view (browser menu, "Toggle device toolbar")

## 4. Hand-in

- [ ] README has the live API link, the live client link, the demo logins and how to run it locally
- [ ] Every teammate can log in to GitHub and sees their own commits and merged pull requests
- [ ] Tag the release:

```
git checkout main
git pull
git tag -a v1.0 -m "Capstone release"
git push origin v1.0
```

- [ ] Send the repository link and the two live links to the instructor

## 5. If something fails

Screenshot the failing line of the smoke test or the page, then check `docs/DEPLOY-API.md` section 6 (common problems).
