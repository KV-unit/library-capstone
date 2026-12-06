# Deploying the API (task F5)

The API runs on **Render** (free web service) and talks to the **Supabase** database. The client goes on Vercel (task P6) and needs the API address from this guide.

## 1. What you need

- The team repository on GitHub, with the F2 to F5 branch merged (it contains `render.yaml` and the `/health` route)
- Your Supabase project, and its **connection string**
- A free account on render.com (sign in with GitHub)

## 2. The database connection string

In Supabase: **Project Settings > Database > Connection string**. Choose the **Session pooler** string (host looks like `aws-0-....pooler.supabase.com`, port 5432). The direct connection only works over IPv6 and many hosts cannot reach it.

Add the schema name at the end, exactly like your local `.env`:

```
postgresql://postgres.xxxx:YOUR-PASSWORD@aws-0-xx.pooler.supabase.com:5432/postgres?schema=library
```

If the password contains symbols such as `@` or `#`, replace each with its percent code (`@` is `%40`, `#` is `%23`), or reset the password to letters and numbers only.

## 3. Create the service on Render

1. render.com > **New +** > **Blueprint** > pick the team repository > **Apply**. Render reads `render.yaml` and creates the `library-api` service. (If you prefer the manual way, **New + > Web Service**, root directory `api`, build command `npm ci --include=dev && npx prisma generate && npm run build`, start command `npx prisma migrate deploy && node dist/main`, health check path `/health`.)
2. When it asks for the values marked "sync: false", fill in:
   - `DATABASE_URL`: the string from section 2
   - `CORS_ORIGINS`: your client address once you have it (for example `https://library-client.vercel.app`). Until then use `http://localhost:5173`. You can change it later in the service's **Environment** tab.
3. `JWT_SECRET` is generated for you. Do not share it.
4. Wait for the first deploy (3 to 5 minutes). When it says **Live**, open `https://library-api.onrender.com/health` (your own address is shown at the top of the service page). You should see `{"status":"ok",...}`.

## 4. Sample data and production accounts

The Prisma seed creates sample genres, books, spaces and demo accounts, including:

- Email: `librarian@example.com`
- Password: `Password123!`

**Do not run `npx prisma db seed` against the production database.** The demo librarian credentials are publicly documented and would allow unauthorized access to librarian functions.

For local development or a disposable staging database, you may run the seed from the `api` folder:

\`\`\`bash
npx prisma db seed
\`\`\`

For production:

- Do not use the sample accounts or sample passwords.
- Create the production librarian account through a secure, administrator-controlled process.
- Use a unique, strong password and keep credentials private.
- Do not expose production database credentials or authentication secrets.

## 5. Check it, then tell Pravien the address

```
cd api
node scripts/smoke.mjs https://library-api.onrender.com --origin https://YOUR-CLIENT.vercel.app
```

Pravien puts the API address into Vercel as `VITE_API_URL` (no slash at the end), and `CORS_ORIGINS` on Render must hold the Vercel address. After changing an environment variable, Render redeploys by itself.

## 6. Common problems

| What you see | Cause and fix |
| --- | --- |
| The first request takes about a minute | Free Render services sleep after 15 minutes. Open `/health` a minute before a demo. |
| Deploy log: `P1001 Can't reach database server` | Wrong connection string, or the direct (IPv6) string was used. Use the Session pooler string. |
| Deploy log: `P1000 Authentication failed` | Wrong password, or special characters in it that were not percent-encoded. |
| Deploy log: `P3009` or `P3018` about a failed migration | Inspect the failed migration and database state before taking action. Do not drop the schema or delete production data as a routine fix. Resolve the migration safely, using a backup and a reviewed recovery plan where necessary. Never seed the production database. |
| The website says "Network error" but `/health` works | `CORS_ORIGINS` does not contain the exact client address (check `https`, and no slash at the end). |
| Login says "Too many requests" | The login limit is 5 a minute per visitor. Wait a minute. |
| `/health` says the database is not reachable | The Supabase free project was paused after a week of no use. Open it in Supabase and press **Restore**. |
| Everything works for one person but the limit counts everybody together | `TRUST_PROXY` was set to `false`. Remove it. |

## 7. Railway instead of Render

The same settings work: root directory `api`, the same build and start commands, the same four environment variables (`DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS`, `NODE_VERSION=20`).

## 8. Environment variables

| Name | Needed | What it is |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string, with `?schema=library` |
| `JWT_SECRET` | yes | Long random text that signs login tokens |
| `CORS_ORIGINS` | yes in production | Comma-separated list of website addresses allowed to call the API. Empty means everyone (local development only) |
| `PORT` | no | Set by the host. Default 3000 |
| `TRUST_PROXY` | no | Leave unset behind Render or Railway. Set to `false` only when running with no proxy in front |
