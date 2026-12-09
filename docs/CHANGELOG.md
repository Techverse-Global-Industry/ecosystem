# Changelog

## Checkpoint 2: Design system (2026-12-09)

### Added

- **`packages/ui`**: shared tokens and three product themes (D-021, D-022), plus:
  - **Components:** Button, IconButton, Badge, StatusBadge (one colour per workflow status across all products), VerificationBadge, Card, Field/Input/Select/Textarea/Checkbox, FilterChips, FilterBar, DataTable (sortable, keyboard-operable rows, loading skeletons, empty state, mobile column hiding), Modal (native dialog, bottom sheet on phones), Tabs, StatTile, Sparkline, BarList, Timeline, Kbd, CommandPalette (⌘K / Ctrl K), HeroMedia and PropertyCard (video-first, network-aware).
  - **Motion:** MotionProvider (honours reduced motion), Reveal, Stagger, KenBurns, CountUp.
  - **Hook:** `useMediaPolicy` (reduced motion, Save-Data, slow networks).
- **TechVerse `/design`:** the "universe of tech" hero is a live canvas starfield with TechVerse at the core. What it offers (Projects, Training, Events, Community) is on the inner orbit and the products (TG Housing, TG Management, TG Arena, TG Secure, TG Commerce) are on the outer orbit, each one a link. Also: marketplace cards, the temporary event highlight and the component gallery.
- **TG Housing `/design`:**
  - A Villa Tour–style hero: aerial Cadjèhoun photo, frosted "Choose your area" card, photo credit.
  - The listings grid with verification states.
  - A multi-property request basket with a sticky bar and request modal.
  - The request status tracker.
  - The Mini Service Apartment room switcher.
  - A tenant dashboard snapshot.
  - The component gallery and photo credits.
- **TG Management `/design`:** a working app shell (sidebar, business switcher, command palette, light/dark), KPI tiles computed from the sample rows, an income vs expenses chart, a verification queue with a record panel (evidence, verify/reject with a required reason, record comments, audit trail) and the planning board.
- **Assets restored from git history:** logos and four licensed Cotonou photos with credits (D-023).

### Verified

- All checks pass: lint, boundaries, typecheck (20 packages), 28 tests and format.
- All three apps build, `/design` included.
- **Browser checks** (desktop 1440 px and phone 375 px):
  - no horizontal overflow on any `/design` page and no console errors
  - verifying a payment updates the KPIs and the queue count, and locks the record
  - ⌘K runs commands, and light/dark mode switches
- WCAG AA contrast passes for every theme token pair.

### Not verified

- Lighthouse scores were not run.
- Reduced-motion and Save-Data fallbacks are implemented but not tested by emulation.
- Android Chrome on a real device is not tested yet.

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
