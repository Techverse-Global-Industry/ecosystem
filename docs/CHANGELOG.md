# Changelog

## Checkpoint 1: Foundation (2026-12-08)

### Added

- **Monorepo.** Turborepo and pnpm, using the exact layout from CLAUDE.md §1b:
  - 4 apps: `techverse`, `housing`, `management` and `worker`.
  - 6 domain packages and 8 platform packages, plus `ui`, `config` and `testing`.
  - Each package has a single `src/index.ts` entry point.
- **Boundary enforcement** (`pnpm boundaries`, dependency-cruiser) for every rule in §1a, plus checks for unresolvable imports, undeclared dependencies and cycles. Verified by adding forbidden imports and confirming CI fails.
- **Database.** Prisma 7 schema covering every entity in spec §30: 58 models across 5 Postgres schemas, with foreign keys, UUIDs, `createdAt`/`updatedAt` and status enums for every workflow. ER diagrams are in `docs/ER.md`.
- **Database-level guarantees** (migration `roles_and_audit`):
  - Least-privilege role per app.
  - Append-only audit log (grants plus a trigger).
  - Verified transactions and rent payments are frozen by triggers.
  - Reference sequences for human-facing IDs.
- **Outbox.** `platform/contracts` (6 versioned zod v1 events), `platform/outbox` (enqueue inside the transaction; delivery with leasing, retries, backoff and consumer de-duplication) and the `apps/worker` job skeleton.
- **First working flow.** Tenant submits a manual rent payment (`domain/tenancy`) → `payment.submitted` → worker → Pending Verification transaction in TG Management (`domain/ledger`).
- **Seed.** 6 management admins, 5 event creators, 2 housing admins, 1 content admin, 3 tenants, 2 students, the Mini Service Apartment with Rooms 1–3, 7 more listings across Cotonou, Abomey-Calavi, Porto-Novo and Ouidah, 3 agents, 6 learning resources, products, events, a request basket and planning tasks. All fictional.
- **Tooling.** ESLint, Prettier, strict TypeScript and a GitHub Actions CI workflow (lint → boundaries → format → typecheck → tests).
- **Docs.** ARCHITECTURE.md (layer diagram and outbox flow), DECISIONS.md, ER.md and this changelog.

### Verified

- **Tests:** 28 pass against real PostgreSQL 17, in 4 suites:
  - contracts
  - auth role and 2FA guard
  - audit append-only and schema isolation for each app role
  - outbox end-to-end: exactly-once delivery, duplicate ignored, rollback writes nothing, forbidden actor writes nothing, retry with backoff, two concurrent workers
- **Other checks:** lint, boundaries, typecheck (20 packages) and format all pass.
- **Builds:** all three Next.js apps build.
- **Seed:** runs, and running it a second time is a no-op.

### Not done yet

- UI (Checkpoint 2), auth flows (Checkpoint 3) and hosted services (Neon, R2, Stream, Inngest, Sentry), which are pending approval.
- Mobile-viewport testing doesn't apply yet: the apps only have placeholder pages.
