# Deploying TechVerse

Three Vercel projects, one worker, one PostgreSQL, three environments. Nothing here has been deployed yet: the accounts and paid services are waiting on your approval (see "Before the first deploy").

| Piece            | Where                                     | Domain (prod)                 |
| ---------------- | ----------------------------------------- | ----------------------------- |
| TechVerse Global | Vercel project, root `apps/techverse`     | `techverseglobal.com`         |
| TG Housing       | Vercel project, root `apps/housing`       | `housing.techverseglobal.com` |
| TG Management    | Vercel project, root `apps/management`    | `manage.techverseglobal.com`  |
| Worker           | a small always-on Node 22 host (D-006)    | none (no inbound traffic)     |
| Database         | Neon or Supabase PostgreSQL 17, with PITR | private                       |
| Files            | Cloudflare R2, private bucket (D-036)     | signed URLs only              |

## Before the first deploy (needs you)

These are launch blockers. Each one is a paid service or account, so each one needs your yes first.

1. **Database host:** Neon or Supabase, in `eu-central-1` (Frankfurt). Point-in-time recovery must be on for prod.
2. **Vercel team:** three projects. Their functions run in `fra1` (`vercel.json`), next to the database.
3. **File storage (D-036):** the apps only have the local-disk driver today. Vercel's disk is temporary, so payment evidence, tenant documents and project files would be lost. An R2 (S3-compatible) adapter must be added and tested before launch.
4. **Email (D-073):** sent through the TechVerse Gmail account until the domain exists. Set `SMTP_PASSWORD` (a Gmail app password) in each project. Later switch to Resend or Postmark by changing the SMTP settings.
5. **Worker host and job runner (D-006):** Inngest, or a small always-on Node host running `pnpm --filter @techverse/worker start`.
6. **Error tracking (D-060):** Sentry or similar. Until then, errors are structured JSON lines in the Vercel and worker logs.
7. **Google sign-in (D-067, optional):** a Google Cloud OAuth client. Register `<app URL>/api/auth/callback/google` for TechVerse and TG Housing, then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in both projects.

## First run on a new database (once per environment)

After `pnpm db:deploy`, create the ledger setup and the first admin. Use the migration (owner) connection string, because the app roles can't create admins:

```bash
BOOTSTRAP_DATABASE_URL=… pnpm --filter @techverse/worker bootstrap -- \
  --email <first admin's email> --name "<their name>" \
  --management-url https://manage.techverseglobal.com \
  --whatsapp https://chat.whatsapp.com/HLcKwvcS1hd1dyIHQQCoTi
```

It prints a one-time set-password link (valid 48 hours). Send it to the first admin. They set a password, turn on two-factor, and add everyone else from the **Team** page of each app (D-066). The script refuses to run once TG Management has an admin.

## Environments

| Environment | Database                   | Vercel                                    | Who uses it            |
| ----------- | -------------------------- | ----------------------------------------- | ---------------------- |
| development | local `pnpm db:local`      | `pnpm dev`                                | developers             |
| staging     | its own database or branch | Preview deployments + `staging.*` domains | testing with fake data |
| production  | its own database           | Production deployments                    | real tenants and money |

- Never point staging at the production database.
- Never seed production (the seed refuses when `NODE_ENV=production`).
- Every secret differs per app and per environment.

## Vercel project settings (each app)

- **Root directory:** `apps/<app>`. Turn on "Include files outside the root directory".
- **Install and build:** taken from `apps/<app>/vercel.json`. The build generates the Prisma client, then builds only that app.
- **Node.js:** 22.
- **Environment variables:** from `infra/env/<app>.env.example`, set separately for Preview (staging) and Production.
  - `DATABASE_URL` uses that app's own login role (`infra/db/README.md`), never the owner.
  - `BETTER_AUTH_SECRET`: 48+ random bytes, different per app and environment.
  - `BETTER_AUTH_URL`: the app's public HTTPS origin.
- **Domains:** add the domain. Vercel issues the certificate and redirects HTTP to HTTPS. The apps also send HSTS.
- **TG Management only:** consider Vercel Deployment Protection or IP limits on top of 2FA. That is optional, and you decide.

## Database roles and migrations

1. Create the database, then run migrations once as the owner.
2. Create one login user per app plus one for the worker, each in its group role (`infra/db/README.md`).
3. Migrations are never run by the apps. Run them with **Actions → Migrate database** (`.github/workflows/migrate.yml`). Each GitHub environment (`staging`, `production`) holds its own `MIGRATION_DATABASE_URL` secret, the owner connection. Require a reviewer on `production`.

**Order for a release with a migration:**

1. Migrate staging, then deploy to staging and test.
2. Migrate production, then promote the deployment.

Migrations must be **additive (expand → contract)**, so the previous deployment keeps working against the new schema. This is what makes an instant rollback safe. Drop a column only in a later release, once nothing reads it.

## Worker

- **Command:** `pnpm install --frozen-lockfile && pnpm db:generate && pnpm --filter @techverse/worker start`
- **Environment:** `infra/env/worker.env.example` (`WORKER_DATABASE_URL` uses the `tv_worker` role).
- **Instances:** run exactly one per environment. Two are safe, because delivery is idempotent and tested with two workers at once, but they add nothing.
- **Shutdown:** stops cleanly on SIGTERM. It logs one JSON line per event or failure; alert on `"level":"error"`.

## Security headers and HTTPS

Every app sends:

- `Strict-Transport-Security`
- `X-Content-Type-Options`
- `X-Frame-Options: DENY`
- `Referrer-Policy`
- `Permissions-Policy`
- `Cross-Origin-Opener-Policy`

Sessions use a separate cookie per subdomain (`tv`, `tgh`, `tgm` prefixes). Vercel sets `x-forwarded-for` itself, so the shared rate limiter (D-031) sees the real client IP.

## Monitoring

- **Apps:** `instrumentation.ts` logs every server error as one JSON line (app, path without the query string, route, digest). Users see the same digest as a reference on the error page.
- **Worker:** JSON lines, with `"level":"error"` on failure.
- **Alerts:** until an error-tracking service is approved (D-060), set a Vercel log drain or log alert on `"level":"error"`.

## Rollback and recovery

See `infra/RUNBOOK.md`.
