# Database setup

## Local (no Docker needed)

```bash
pnpm db:local      # PostgreSQL 17 on localhost:54329, data in ./.pgdata (leave running)
pnpm db:deploy     # apply migrations
pnpm db:seed       # fictional demo data (needs SEED_DEFAULT_PASSWORD in .env)
```

## Runtime roles (every environment)

Migrations create NOLOGIN group roles. Create one LOGIN user per app and environment, and grant it exactly one group:

```sql
CREATE ROLE techverse_web LOGIN PASSWORD '<from secret manager>' IN ROLE tv_app_techverse;
CREATE ROLE housing_web   LOGIN PASSWORD '<from secret manager>' IN ROLE tv_app_housing;
CREATE ROLE manage_web    LOGIN PASSWORD '<from secret manager>' IN ROLE tv_app_management;
CREATE ROLE worker        LOGIN PASSWORD '<from secret manager>' IN ROLE tv_worker;
```

Each app's `*_DATABASE_URL` uses its own user. Only CI/CD runs migrations, using the owner `DATABASE_URL`.

## Environments

Use separate databases (or Neon branches) for dev, staging and prod. Never point a dev or staging app at prod, and never seed prod (the seed refuses when `NODE_ENV=production`).

## Backups

Point-in-time recovery is required in prod. Today production is on Neon's free plan (6-hour rewind) plus a nightly full copy to R2 with a restore test (`.github/workflows/db-backup.yml`, D-075). Restore procedure, verification script and drill log: `infra/RUNBOOK.md`.
