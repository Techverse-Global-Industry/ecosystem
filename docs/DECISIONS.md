# Decisions and assumptions

Each entry records what was decided, why, and whether it still needs the owner's confirmation. **⚑ = flagged for your review.** Approved changes are recorded here, not made silently (spec §45).

## Foundation (Checkpoint 1, 2026-12-08)

### D-001 Toolchain versions

pnpm 10.34, Turborepo 2, Next.js 16.5 (App Router), React 19, Tailwind 4, Prisma 7.10, zod 4 and Vitest 3. TypeScript is pinned to **5.9**, not 7.0, because typescript-eslint does not support TypeScript 7 yet. Revisit once it does.

### D-002 Five Postgres schemas, not three ⚑

The brief asks for three app schemas plus the outbox table. Two more were added:

- `identity`: one identity per person, with role memberships per app.
- `platform`: outbox, inbox (`ProcessedEvent`), audit log and notification log.

They are shared infrastructure, so they don't belong to any one app. Each app still writes only to its own app schema.

### D-003 Least-privilege database roles

NOLOGIN group roles: `tv_app_techverse`, `tv_app_housing`, `tv_app_management` and `tv_worker`. Each environment creates LOGIN users that belong to exactly one of them (`infra/db/README.md`). `tv_worker` can write to all three app schemas because it runs the outbox consumers that apply events to the receiving app. This is the one deliberate exception, and it is limited to the worker.

### D-004 Boundary rules use dependency-cruiser

`eslint-plugin-boundaries` matches file patterns. dependency-cruiser resolves `@techverse/*` workspace imports through pnpm symlinks to their real paths, which makes package-name imports and relative imports equally enforceable. ESLint `no-restricted-imports` also blocks React and Next.js in domain packages.

### D-005 Internal packages ship TypeScript source

Every workspace package's `exports` points at `src/index.ts`, with no build step. Next.js compiles them through `transpilePackages`, and the worker runs with `tsx`. Contract schemas live in `packages/platform/contracts/src/events/` rather than `contracts/events/`, so the package keeps a single entry point.

### D-006 Job runner: Inngest (proposed) ⚑

Worker jobs are plain functions: `apps/worker/jobs/*.ts`. Locally, `apps/worker/main.ts` polls the outbox. In production they will be registered with **Inngest**, because it hosts from the worker app, has built-in retries and logs, and fits Vercel. **Inngest is a paid service beyond its free tier, so it needs your approval before Checkpoint 7.**

### D-007 Local and test database: embedded PostgreSQL 17

This machine has no Docker or Postgres, so `embedded-postgres` runs a **real** PostgreSQL 17 server (`pnpm db:local` for development, one throwaway server per test run). That means tests exercise real constraints, triggers and grants. Production target: Neon, with point-in-time recovery and staging branches. **Pending approval as a paid service.** ⚑

### D-008 Two event tables

- `housing.Event`: submissions from the five TG Housing event creators (draft → submitted → approved/rejected → published).
- `techverse.Event`: TechVerse's own events, plus approved TG Housing events projected through `event.approved` (`sourceEventId` is unique, so a projection is never duplicated).

This keeps approval inside TG Housing, where the event creators live (spec §9, §17), and still lets TechVerse show them.

### D-009 Receipts are issued by the source app ⚑

This follows the master prompt §1c. When TG Management verifies a payment, `payment.verified` flows back and TG Housing (rent) or TechVerse (project sale) issues the receipt. That's why `housing.Receipt` and `techverse.Receipt` exist. TG Management keeps a `ReceiptReference` linked to the transaction, sent back through `receipt.issued`, which matches spec §30's "ReceiptReference". **Open:** who issues receipts for income an admin enters directly in TG Management (spec §22)? Decide in Checkpoint 6.

### D-010 Payments are verified in TG Management ⚑

Per the master prompt (Checkpoint 6), Housing and TechVerse payments arrive in TG Management as Pending Verification and are verified there. Spec §14 says "admin reviews" without naming the system. **Confirm that housing admins should not verify rent in TG Housing itself.**

### D-011 `Course` model added

Courses/Training is a public module in spec §4, but it isn't in §30's entity list. A minimal `techverse.Course` was added. No course content was invented, and the seed creates none.

### D-012 Money and references ⚑

- Amounts are `Decimal(18,2)` plus an ISO currency, defaulting to **XOF**. Contract events carry money as decimal strings, never floats.
- Human-facing references (`TGM-TXN-2026-000812`, `TGH-PAY-…`) come from Postgres sequences. They are unique but **not gap-free**. **Confirm whether receipt numbers must be gap-free for accounting in Benin.**

### D-013 Verified records are frozen by the database

Triggers stop verified transactions and rent payments from being edited or deleted. Corrections are new records (`adjustsId` / `adjustsPaymentId`) plus audit entries. See ARCHITECTURE.md → Database.

### D-014 Next.js 16 uses `proxy.ts`

Next.js 16 renamed `middleware.ts` to `proxy.ts`. The session and role guard (Checkpoint 3) will live in each app's `proxy.ts`, with the real checks in domain `policies.ts`.

### D-015 One `HOUSING_ADMIN` role for now ⚑

Spec §9 describes housing content administration and tenant/payment administration as separate internal access. The roles enum has a single `HOUSING_ADMIN` for now. **Confirm whether you want two roles (content vs tenants and payments).** This is cheap to split in Checkpoint 3.

### D-016 Five event creators is a policy, not a database constraint

Spec §9 says "exactly five _initial_" accounts, which implies the number may grow. The limit will be a configurable domain policy (Checkpoint 5), not a database CHECK.

### D-017 Seed data is fictional

Every seeded person, agent, property and price is fictional demo data. Emails use the reserved `example.com` domain. The seed refuses to run when `NODE_ENV=production`. The WhatsApp community link is an unpublished placeholder until you provide the real one. ⚑

### D-018 Removed files

The previous repository contents, including the old `AGENTS.md` design note, were deleted on request and remain in git history (commit `da2c8ae`). The one brand rule from that note, **keep the TechVerse gold accent**, is carried into D-019.

## Design direction (from your brief, 2026-12-08)

### D-019 Product identities ⚑

- **TechVerse Global: "a universe of tech."** A deep-space canvas where TechVerse is the core and each product (TG Housing, TG Management, TG Arena, TG Secure…) is a body in orbit. The ecosystem-of-products idea becomes literal navigation. The gold accent is kept. Clean sans-serif typography, motion-rich but fast.
- **TG Housing: cinematic real estate rooted in Benin.** Modelled on two references:
  - MotionSites _Villa Tour_: a full-bleed aerial hero with a frosted glass info card ("choose your street").
  - _Zenith Realty_: a calm white listings grid with large photos and a clear process section.

  Re-grounded in Cotonou and coastal Benin: lagoon and Atlantic light, laterite red earth, palm green, warm sand.

- **TG Management: a state-of-the-art operating app.** Dense, calm, keyboard-first (command palette), data before decoration, subtle motion only.

### D-020 MotionSites designs are references, not imports ⚑

The MotionSites account has no Studio plan and no membership. All the referenced designs (Villa Tour, Zenith Realty, the space and dashboard designs) are **premium and locked**, so their code and media cannot be used. The UI will be original code that follows their layout and mood, and **no MotionSites media will be used**. Hero media for TG Housing needs a decision about Benin imagery: see the CHANGELOG's "next" section.
