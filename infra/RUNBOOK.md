# Runbook: rollback, backups and recovery

Spec §34 and §42 require backups, a tested restore, and a rollback and recovery plan. This page is that plan.

## 1. A bad deploy (the code is wrong, the data is fine)

1. In Vercel, open the affected project, then **Deployments**. Pick the last good deployment and choose **Instant Rollback**. It takes seconds, and each app rolls back on its own.
2. **Worker:** redeploy the previous commit on the worker host.
3. **Why this is safe:** migrations are additive (expand → contract, `infra/DEPLOY.md`), so the older code still works against the newer schema.
4. **Never** roll back by reverting a migration on production. Fix forward with a new migration.
5. Write down what happened and the fix in `docs/CHANGELOG.md`.

## 2. The outbox is stuck (payments not reaching TG Management)

- **Symptom:** a payment is submitted in TG Housing or TechVerse but doesn't appear in the TG Management verification queue.
- **Check:**
  - the worker logs, for `"message":"outbox pass failed"`;
  - `platform.OutboxEvent`, for rows that are not delivered, with their `attempts` and `lastError`.
- **Fix:** fix the cause and restart the worker. Delivery is idempotent, so re-delivering is safe and duplicates are skipped. Nothing is lost while the worker is down: events wait in the outbox.

## 3. Data is wrong or lost (restore)

**Prefer a correction over a restore.** Financial records are never edited. A wrong verified transaction is fixed with an adjustment record in TG Management, and that is audited.

**Restore only for real loss or corruption:**

1. **Stop writes:** pause the worker, and put the affected apps in maintenance (roll back to a deployment that shows maintenance, or remove the domain temporarily).
2. **Restore to a new database or branch** at a point in time just before the incident, with the host's point-in-time restore (Neon: create a branch from a timestamp; Supabase: PITR restore to a new project). **Never restore over the live database.**
3. **Verify the restore** against the live database or the last known good one:
   ```bash
   SOURCE_DATABASE_URL=<live owner URL> RESTORED_DATABASE_URL=<restored owner URL> \
     pnpm --filter @techverse/platform-db restore:verify
   ```
   It checks tables, row counts, migrations, ledger totals, reference sequences, roles, and that the audit log is still append-only. Differences in tables written continuously (outbox, sessions, notifications, audit) are shown as warnings for you to judge.
4. **Re-point the apps' and worker's `DATABASE_URL`** at the restored database (same role names), redeploy, then resume the worker.
5. **Record the incident:** what was lost between the restore point and the incident, and how it was re-entered. Record it in the audit trail (as comments on the affected records) and in `docs/CHANGELOG.md`.

## 4. Backups and restore drills

| What                   | Production                              | Staging       |
| ---------------------- | --------------------------------------- | ------------- |
| Point-in-time recovery | On, at least 7 days (your plan choice)  | Optional      |
| Restore drill          | **Before launch**, then every quarter   | Before launch |
| Who                    | One TG Management admin + the developer | Developer     |

**Restore drill:**

1. Restore production to a new branch at "now − 1 hour".
2. Run `restore:verify` against production. Expect only warnings on the continuously written tables.
3. Sign in to a staging deployment pointed at the restored branch, and open a tenant receipt and a ledger record.
4. Delete the branch.
5. Note the date and the result below.

**Local drill:** `pnpm db:restore-drill` makes an online physical backup of `./.pgdata` while the apps and worker keep running, restores it on port 54330, runs the same verification, and removes the copy.

### Drill log

| Date       | Environment | Result | Time to restore | Notes                                                                                         |
| ---------- | ----------- | ------ | --------------- | --------------------------------------------------------------------------------------------- |
| 2026-12-09 | local dev   | PASS   | 1.5 s           | 62 tables, 394 rows, 5 migrations, ledger totals, sequences, roles, audit append-only         |
| 2026-12-14 | staging     | PASS   | 2 min 16 s      | Nightly-backup workflow, manual run: production dump from R2 restored into staging, 65 tables |
| —          | production  | due    |                 | Restore a copy to a new Neon branch once real data exists (after launch)                      |

## 5. Secrets

- Secrets live only in Vercel, the worker host and GitHub environment secrets. `.env*` files are git-ignored, and only `*.example` files are committed.
- **If a secret leaks:**
  1. Rotate it at the source (database password, `BETTER_AUTH_SECRET`, provider key).
  2. Update the environment and redeploy.
  3. Rotating `BETTER_AUTH_SECRET` signs everyone out of that app, which is expected.
