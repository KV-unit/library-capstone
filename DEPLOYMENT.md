# Deployment Guide

This project uses Vercel for the React client, Render for the NestJS API,
and Supabase PostgreSQL for the database.


## Live Services

| Service | URL |
|---|---|
| Client | https://library-client-sigma.vercel.app |
| API | https://library-api-bey4.onrender.com |
| API health | https://library-api-bey4.onrender.com/health |
| Swagger documentation | https://library-api-bey4.onrender.com/docs |

The client deployment has responded successfully. The API health
endpoint was verified on 6 December 2026 and returned HTTP 200.

The live Swagger endpoint currently returns HTTP 404, although
Swagger is configured in the API source code. Verify the endpoint
again after deploying the updated API.

## 1. Database Configuration

Create a PostgreSQL database using Supabase.

Configure the API environment variables in Render:

- `DATABASE_URL`: PostgreSQL connection string, including `?schema=library`.
- `JWT_SECRET`: A strong, unique secret.
- `CORS_ORIGINS`: The exact deployed client URL.
- `PORT`: Supplied by the hosting platform where applicable.

Never commit database credentials or authentication secrets.

## 2. Deploy the API

The API is configured for Render through `render.yaml`.

The deployment process should:

1. Install dependencies.
2. Generate the Prisma client.
3. Build the NestJS application.
4. Apply committed migrations using `prisma migrate deploy`.
5. Start the API.
6. Verify the `/health` endpoint.

See [the detailed API deployment guide](docs/DEPLOY-API.md).

## 3. Deploy the Client

Deploy the `client` directory using Vercel.

Set the following environment variable:

`VITE_API_URL=https://library-api-bey4.onrender.com`

Configure the API's `CORS_ORIGINS` to include:

`https://library-client-sigma.vercel.app`

Redeploy the client after changing its environment variables.

## 4. Production Database Safety

**Never run the development seed against the production database.**

The seed creates demonstration accounts, including a librarian account
whose credentials are publicly documented.

For production:

- Apply migrations using `prisma migrate deploy`.
- Do not run `npm run db:seed` or `npx prisma db seed`.
- Create production administrator accounts through a secure process.
- Use unique, strong passwords.
- Keep credentials private.
- Back up the database before recovery or migration operations.

Do not use destructive schema-reset commands as routine deployment fixes.

## 5. Deployment Verification

After deployment:

1. Open the client URL.
2. Check the API `/health` endpoint.
3. Open Swagger at `/docs`.
4. Test authentication.
5. Confirm that the client can communicate with the API.
6. Verify that CORS permits the deployed client origin.
7. Test essential patron and librarian workflows.

## 6. Troubleshooting

| Problem | Recommended action |
|---|---|
| API unavailable | Check Render service status and deployment logs. |
| Database connection failure | Verify the Supabase connection string and credentials. |
| CORS error | Check the exact client URL in `CORS_ORIGINS`. |
| Prisma migration failure | Inspect migration logs and database state. Do not drop production data as a routine fix. |
| Client cannot reach API | Verify `VITE_API_URL` and API availability. |

For more detailed API configuration and hosting instructions, consult
[docs/DEPLOY-API.md](docs/DEPLOY-API.md).
