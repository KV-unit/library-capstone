# Contributing

Read `docs/TEAM.md` first: it says who owns what and lists every task.

## Set up on your own computer

You need Node.js 20 or later, Git, and a free Supabase project of your own (so nobody overwrites anyone else's test data).

```powershell
git clone <the repository address Forbes sent you>
cd library-capstone-team

cd api
npm install
Copy-Item .env.example .env      # then open .env and put your own DATABASE_URL (and JWT secret) in it
npx prisma migrate deploy
npx prisma db seed
npm run start:dev                # the API, leave this window open

cd ..\client
npm install
npm run dev                      # the client, in a second window
```

Sample logins after the seed: `librarian@example.com` and `amani@example.com`, password `Password123!`.

`.env` is ignored by git. Never paste a database address or key into an issue, a pull request or a chat screenshot.

## Every task

1. `git checkout main` then `git pull`.
2. `git checkout -b feat/<task id>-<short-name>`, for example `feat/P1-reviews-ui`.
3. Work in small commits (`feat: ...`, `fix: ...`, `test: ...`, `docs: ...`).
4. Run the tests for the part you changed (`npm test` in `api` or `client`) and make sure `npm run build` works.
5. `git push -u origin <your branch>`, then open a pull request on GitHub and fill in the template.
6. Ask your reviewer (see `docs/TEAM.md`), fix their comments, then "Squash and merge".

## If git says there is a conflict

Do not guess. Run `git status`, send a screenshot to the group, and Forbes will help. Never use `git push --force` on `main`.
