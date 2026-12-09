# Acceptance criteria: spec §42

Checked at Checkpoint 7 (2026-12-09), on the local stack, with production builds where it matters. Nothing is deployed yet, so anything that needs a live HTTPS site or a real phone is marked **pending deploy**.

**Legend:**

- **PASS:** verified by tests and/or in the browser.
- **PARTIAL:** done in code, but one step needs a deployment or your decision.
- **NOT MET:** not built.

## Product criteria

| #   | Criterion                                                                                 | Result           | Evidence                                                                                                                                                                                                                                                                                                                                                  |
| --- | ----------------------------------------------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | A normal user can browse TechVerse and TG Housing on a phone and desktop                  | **PASS** (local) | Every public, tenant and admin page was checked at 375 px and 1440 px in Checkpoints 4–6. Listings and the marketplace are paginated. Videos are lazy-loaded and network-aware. Real-device and Lighthouse runs are pending deploy.                                                                                                                       |
| 2   | Supported devices can install the PWA                                                     | **PARTIAL**      | All three apps have a manifest (name, standalone, 192/512 and maskable icons), a service worker with a fetch handler, and an offline page. On a production build: the service worker was active, the manifest was valid, and the offline page was served with the server stopped. Install on Android Chrome needs HTTPS on a real domain: pending deploy. |
| 3   | Public/private boundaries work                                                            | **PASS**         | Tests: drafts are invisible to the public (catalog, listings, events); agent details are housing-admin only; downloads need the caller's own entitlement (404 otherwise); private routes redirect signed-out users; app database roles can't read other apps' schemas.                                                                                    |
| 4   | Tenants can see only their own data                                                       | **PASS**         | `tenancy policies`: "a tenant sees only their own tenancy; tenant B, creators and other admins see nothing". Only the tenant submits their rent. Tenant receipts are checked per request.                                                                                                                                                                 |
| 5   | Admins can manage records                                                                 | **PASS**         | Housing admin: properties, rooms, agents, tenants, approvals (Checkpoint 5). TG Management: ledger, verification, setup, planning (Checkpoint 6). Browser flows were checked.                                                                                                                                                                             |
| 6   | Event creators cannot access financial/tenant administration                              | **PASS**         | Tests: "event creators never reach tenant data (spec §9)"; ledger, catalog and ops policies are tested for every role.                                                                                                                                                                                                                                    |
| 7   | Payments produce traceable transaction records                                            | **PASS**         | Outbox e2e: the payment and `payment.submitted` are written in one transaction, delivered exactly once (even with two workers), and arrive as Pending Verification in the ledger with the source reference.                                                                                                                                               |
| 8   | Verified payments generate receipts                                                       | **PASS**         | TechVerse and TG Housing receipts come from `payment.verified`. TG Management income gets a `TGM-RCT` receipt. Receipts print the ledger reference.                                                                                                                                                                                                       |
| 9   | Reminders can be scheduled                                                                | **NOT MET** ⚑    | The SMS reminder schedule is Phase 2 in the master prompt, and the job is a stub. You need to decide (D-064).                                                                                                                                                                                                                                             |
| 10  | Properties show accurate status                                                           | **PASS**         | Test: "room status changes instantly and the listing follows". Agent-supplied listings stay unpublished until verified.                                                                                                                                                                                                                                   |
| 11  | All critical actions are auditable                                                        | **PASS**         | The append-only `platform.AuditLog`: the app roles have no UPDATE/DELETE, and a trigger blocks even the owner (tested). Every admin action writes before/after. There's a read-only viewer in TG Management.                                                                                                                                              |
| 12  | TG Management shows income/expense movement, and six equal admins use individual accounts | **PASS**         | The dashboard and reports are computed from ledger rows (tested). The seed creates 6 individual admins with no super admin. 2FA is required. A second admin must verify (D-056).                                                                                                                                                                          |

## Production criteria

| #   | Criterion                | Result                                      | Evidence                                                                                                                                                                                                                                                                                         |
| --- | ------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 13  | HTTPS                    | **PARTIAL**                                 | HSTS on every app. Vercel issues certificates and redirects HTTP. Pending deploy.                                                                                                                                                                                                                |
| 14  | Backups                  | **PARTIAL**                                 | Local online backup and restore drill **PASS**: 62 tables, 394 rows, ledger totals, sequences, roles and audit protection were verified in 1.5 s (`pnpm db:restore-drill`). The same check runs against a host restore (`restore:verify`). Production PITR and its drill need the database host. |
| 15  | Secret management        | **PASS** (repo) / pending deploy            | No secrets in git (only `*.example`). Per-app and per-environment secrets are documented. The migration secret is scoped to GitHub environments.                                                                                                                                                 |
| 16  | Error monitoring/logging | **PARTIAL**                                 | Structured JSON error logs in all three apps and the worker, with user-visible reference digests. An alerting or tracking service needs approval (D-060).                                                                                                                                        |
| 17  | Tested authorization     | **PASS** (domain and integration) / **gap** | Policy tests for every role in every domain, auth integration tests (per-app sessions, 2FA gate, lockout, shared rate limit) and database-role tests. **Gap:** the browser-level Playwright multi-account suite from the master prompt hasn't been written.                                      |
| 18  | Rollback/recovery plan   | **PASS** (written) / drill pending          | `infra/RUNBOOK.md`: Vercel instant rollback with expand→contract migrations, outbox recovery, PITR restore to a new branch with verification, and a drill log.                                                                                                                                   |

## What blocks launch

1. **Services to approve** (`infra/DEPLOY.md`):
   - database host
   - Vercel
   - R2 file storage (uploads don't work on Vercel without it, D-065)
   - email for password resets (D-029)
   - worker host
   - error tracking
2. **Real content:** payment instructions, the WhatsApp link, About/Contact copy.
3. **Decision:** reminders before launch or in Phase 2 (D-064).
4. **After deploy:**
   - install test on Android Chrome
   - Lighthouse mobile (targets: Performance ≥ 85, Accessibility ≥ 95, Best Practices ≥ 95)
   - staging and production restore drills
5. **Recommended:** the Playwright multi-account suite (criterion 17).
6. **Legal and provider checks for Benin:** data protection (tenant and payment data), and the payment and SMS providers.
