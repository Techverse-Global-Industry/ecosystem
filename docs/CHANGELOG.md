# Changelog

## Free worker and a second admin (2026-12-14)

- **Worker on GitHub Actions (D-076):** a scheduled pass every 10 minutes, free because the repository is public. The worker has a new one-pass mode (`pnpm --filter @techverse/worker pass`) and a public-logs mode that keeps error details out of the log.
- **Second admin:** cxdemxn@gmail.com is an admin of all three apps on production, so two admins exist for the two-person verification rule.

## First deploy (2026-12-14)

- **Live on Vercel:** TechVerse https://techverse-one.vercel.app, TG Housing https://tg-housing.vercel.app, TG Management https://tg-management-eta.vercel.app. Each app connects with its own database login.
- **First admin on production:** Captaink, with the TechVerse Global and TG Housing businesses, the ledger categories and the WhatsApp link. The set-password link points to the `-eta` Management address.
- **Fixed:** the bootstrap's transaction now allows 2 minutes. Prisma's 5-second default timed out from outside Frankfurt (it rolled back cleanly). The documented command no longer has a `--`, which pnpm 10 passes through to the script.
- **Fixed:** the Google button on the TechVerse and TG Housing sign-in and sign-up pages now follows the language (it stayed in English).
- **Worker:** its production database login is ready and tested; it waits for a host (`docs/LAUNCH.md` step 7).

## Launch services and a launch tracker (2026-12-14)

- **File storage (D-074):** Cloudflare R2 driver in `platform/storage`, used when the four `R2_*` settings are present. Private bucket, no CORS, existing files never overwritten, project downloads by signed links of 15 minutes or less. Tested live against the staging bucket.
- **Database (D-075):** Neon free plan in Frankfurt with `production` and `staging` branches. Production is migrated.
- **Nightly backup (D-075):** `.github/workflows/db-backup.yml` copies production to the private `techverse-backups` R2 bucket every night (kept 30 days). The manual restore test into staging passed: 65 tables in 2 min 16 s.
- **Code on GitHub:** `Techverse-Global-Industry/ecosystem`, with CI, migrations and backups as Actions.
- **`docs/LAUNCH.md`:** one tracker for everything left before launch, easiest first, with owners. `infra/DEPLOY.md` now has a service-by-service status table; `docs/ACCEPTANCE.md` criterion 14 is PASS for nightly backups (full PITR needs a paid plan).
- **Fixed CI on `main`:** a formatting warning in `docs/DECISIONS.md`, and behind it a typecheck race: `platform-db`'s typecheck re-ran `prisma generate` while the apps were reading the client. CI generates the client once beforehand, so the typecheck no longer does.

## Password-reset emails through Gmail (2026-12-13)

- **D-073:** password-reset emails are sent through an SMTP connection. It's set up for the TechVerse Gmail account now and can switch to Resend or Postmark later by changing settings only.
- The email is in the person's language. Each send is logged as SENT or FAILED, and the reset link is never stored.
- Settings: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` (added to `infra/env/*.env.example`). Without a password, emails are only logged, as before.
- Tests: 5 for the sender and templates, 2 for the reset flow (sent in French or English; a failure is recorded).

## Naira payments, bilingual staff screens, language-aware notifications, browser tests (2026-12-13)

- **Naira (D-071):**
  - TG Management admins set the naira rate on the Businesses page; it reaches TechVerse and TG Housing through the outbox (`exchange-rate.set` v1).
  - Order and rent pages show "Send ₦X" with the Jaiz Bank account. Payers choose MoMo (FCFA) or naira; naira must cover the price at today's rate.
  - Payments and ledger transactions keep the FCFA owed plus the naira sent and the rate. Migration `naira_rate_and_locale`.
- **English/French everywhere (D-068):**
  - The switch is now on every screen: all of TG Management, the housing admin, the TechVerse content admin, event creators and every sign-in screen.
  - Status badges, the Team page, tables and the command palette follow the language.
- **Notifications in each person's language:** reminders and payment and event updates are written in both languages. The language comes from the switch (saved on the account) or the language at sign-in; French if unknown.
- **Browser tests (D-072):** `pnpm e2e`, 19 Playwright tests that sign in as each role and try forbidden actions. Acceptance criterion 17 is now PASS.
- **Errors in the visitor's language:** payment, rent and team errors are worded from error codes, not English text.
- **Tests:** 145 unit and integration tests (4 new naira end-to-end, 3 conversion, 2 language) plus the 19 browser tests, all passing.
- **Checked in the browser (phone size):**
  - set a test rate of 2.65 in the French TG Management screen
  - a new 8 000 FCFA order showed "Envoyez ₦21 200" with the Jaiz Bank details, no sideways scrolling

## Your launch answers: team, Google, English/French, rent (2026-12-12)

- **English and French (D-068):** an EN | FR switch in the header of TechVerse Global and TG Housing. All public pages, sign-in, accounts, the tenant dashboard, rent payment, QR onboarding and error pages are translated. The first visit follows the browser's language, else French. Admin areas stay in English for now.
- **Team pages (D-066):** in all three apps, admins add and remove each other and hand over access with a one-time set-password link (copy or send on WhatsApp). TG Housing admins also add event creators (max five). New domain package `packages/domain/staff`.
- **First admin:** `pnpm --filter @techverse/worker bootstrap` creates the businesses, ledger categories, WhatsApp link and the first admin (all three admin roles) on a fresh database, then prints their link (`infra/DEPLOY.md`).
- **Google sign-in (D-067):** for customers and tenants, switched on by `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`. Admins are refused Google sessions, because they skip the authenticator code.
- **Rent (D-050):** tenants pay 1–12 whole months at once; the server sets the period and the amount. One payment awaits verification at a time. Approving an existing tenant can set their next rent date.
- **Marketplace categories:** content admins add and rename departments and categories (`/admin/categories`).
- **Your details:** MTN MoMo number and account name on the TechVerse order page and the rent page (`MOMO_NUMBER`, `MOMO_ACCOUNT_NAME`); phone, email, office and 24-hour opening on Contact and in both footers; the real WhatsApp community link; About restructured.
- **Decisions:** D-012, D-015, D-019, D-023, D-030, D-037, D-040, D-044, D-047, D-050 and D-052 resolved with your answers; D-066 to D-070 added. Still open: the naira account and a French read-through. The single overdue reminder is confirmed.
- **Tests:** 136 pass, including 8 new staff tests (adding, duplicates, roles, 2FA, last admin, set-password link used once then sign-in), 2 Google tests (admins refused), rent-period tests, multi-month payment end to end, and the bootstrap.
- **Checked in the browser:** TechVerse and TG Housing in French and English on a 375 px phone (no sideways scrolling); adding a person on the TG Management Team page shows the link and the WhatsApp button.

## Rent reminders (2026-12-09)

- **D-064 resolved:** spec §42's "reminders can be scheduled" is now met.
- **Schedule:** the worker sends in-app rent reminders 10, 5 and 3 days before the due date, on the due date, and once when overdue. It runs every hour, in Benin time, from 08:00.
- **Rules:**
  - each stage is sent once per due date, even with two workers
  - reminders pause while a payment is pending verification
  - after a missed day, only the current stage is sent
- **Where they show:** on the tenant dashboard, and in a reminder log on the housing admin Tenants page (stage, channel, time, result).
- **Tests:** 3 schedule tests and 6 end-to-end tests. 123 tests pass in total.
- **Checked in the browser:**
  - running the job for 22 December sent Mawuli Kpadonou's 10-day reminder once; a second run sent nothing
  - the admin log shows it, and the page fits 375 px
- **Note for deploys:** after this release's migration (`shared_rate_limit`), running servers must restart, because sign-in checks the database schema at startup. The normal order (migrate, then deploy) handles this.

## Checkpoint 7: PWA, hardening and launch readiness (2026-12-09)

### Added

- **PWA (all three apps):**
  - web app manifests with 192/512 and maskable icons (generated from the brand marks by `scripts/make-pwa-icons.py`), plus Apple touch icons
  - a service worker that caches only static assets and shows an offline page when there's no network; pages and private files are never cached (D-062)
  - branded `offline.html`, `not-found` and `error` pages, and a last-resort `global-error`
- **Monitoring:**
  - `instrumentation.ts` in each app logs server errors as JSON lines, with the same reference digest shown to the user
  - the worker logs JSON and survives a failed outbox pass (D-060)
- **Shared sign-in rate limiting:** moved to Postgres (`identity.RateLimit`, migration `20261209200000_shared_rate_limit`), so it holds across all server instances (D-031)
- **Backups:**
  - `restore:verify` compares a restored database with its source (tables, rows, migrations, ledger totals, sequences, roles, audit protection)
  - `pnpm db:restore-drill` does an online backup and restore of the local database, then runs that check
- **Deployment:**
  - `vercel.json` per app (Frankfurt region, D-061)
  - a manual "Migrate database" workflow per environment
  - Dependabot
  - `infra/DEPLOY.md`, `infra/RUNBOOK.md` (rollback, outbox recovery, restore, drill log) and `infra/env/worker.env.example`
- **`docs/ACCEPTANCE.md`:** pass/fail against spec §42

### Security

- HSTS and `Cross-Origin-Opener-Policy` on every app; `sw.js` is served uncached
- **Fixed:** a project file whose name contained characters such as "–" crashed its download. The header now uses an ASCII fallback plus the exact UTF-8 name.
- **Review:**
  - every server action resolves the actor and calls a domain policy
  - every file route checks authorization first
  - the one raw SQL call uses a constant
  - no `dangerouslySetInnerHTML`
  - sign-in redirects are same-site only
- **Dependencies:** patched `effect` (high); accepted test-only advisories (D-063)

### Verified

- **Production builds of all three apps:**
  - the service worker is active; the manifest is valid
  - the offline page is served with the server stopped
  - the 404 page works
  - TG Management serves its PWA files to signed-out visitors and still redirects its pages to sign-in
- **Restore drill:** PASS in 1.5 s. An empty database fails every check.
- **Checks:** 114 tests pass, along with lint, the boundary check, typecheck and Prettier; 375 px checks of the new pages.

### Open (needs you)

- **Services:** database host, Vercel, R2, email, worker host, error tracking (D-065)
- **Reminders before launch** (D-064)
- **After deploy:** Android install test, Lighthouse, production restore drill

## Checkpoint 6 follow-up: two-person rule (2026-12-09)

- **D-056 resolved:** an admin can no longer verify or reject a transaction they recorded; a second admin must decide. The domain enforces it (`SELF_DECISION`), and the UI shows a note instead of the buttons.
- **Tests:** a new end-to-end test covers this. 113 tests pass, along with lint, the boundary check, typecheck and Prettier.

## Checkpoint 6: TG Management (2026-12-09)

### Added

- **Ledger domain:**
  - manual income and expense records (all spec §21 fields), drafts, cancellation with a reason
  - corrections as new records (D-055)
  - receipts for income recorded in TG Management (D-054)
  - businesses and configurable categories (D-057)
  - a dashboard and filtered reports computed from ledger rows
  - CSV and PDF export (D-058)
  - the audit-trail query
- **Ops domain:** permanent comments on transactions and tasks; the planning board (Backlog → … → Completed / Cancelled, D-059).
- **`housing.snapshot` contract:** TG Housing publishes occupancy and overdue rent every 15 minutes through the outbox, and TG Management stores it (D-053). The management app still never reads the housing schema.
- **Receipts:** TG Housing and TechVerse receipts now store and print the TG Management transaction reference.
- **`platform/documents`:** paginated table-report PDFs.
- **TG Management app** (replacing the Checkpoint 3 placeholder), built on the `/design` shell:
  - **Shell:** sidebar, ⌘K command palette, dark/light mode.
  - **Overview:** income, expenses, net and pending; 6-month chart; breakdowns by business, property and category; occupancy; overdue rent; recent activity; overdue tasks.
  - **Ledger:** filtered and paginated, with a record page (details, evidence, decision, cancel, correction, receipts, comments, history) and a form for new records with evidence upload.
  - **Other screens:** verification queue, receipts, reports with export, planning board with a task panel, audit-trail viewer, businesses and categories.

### Verified

- **Tests:** 112 pass. New: 11 TG Management end-to-end tests on real Postgres, plus 2 planning unit tests.
- **Browser, end to end:**
  - **Records:** an admin records income, comments, and verifies it. Receipt `TGM-RCT-2026-000001` is issued and its PDF opens.
  - **Dashboard:** shows the figures and TG Housing occupancy (delivered by the worker).
  - **Exports:** CSV and PDF download.
  - **Planning:** a task is created, shown as overdue, and moved.
  - **Light mode** works.
- **Other checks:**
  - every screen fits at 375 px
  - signed-out requests to pages, exports and receipts redirect to sign-in
  - lint, boundaries and typecheck (21 packages) pass, and all three apps build

### Fixed along the way

- Planning board text that is hidden from sight but kept for screen readers widened the page on phones. Scroll containers are now the positioning context.

## Checkpoint 5: TG Housing (2026-12-09)

### Added

- **Domain packages:**
  - **property:** listing search that never exposes agents, notes or exact addresses; the request basket's state machine, whose outcome is derived from the per-property checks; availability checks through the source agent with last-checked times; instant room status; listing and agent admin; stale-listing detection.
  - **tenancy:** unit QR codes; onboarding that's verified before anything is linked; tenant dashboard; rent payment results (receipt, next due date, notification, `receipt.issued`).
  - **events:** creator drafts and submission; housing-admin approval (publishes and sends to TechVerse) or rejection with a reason.
- **`platform/documents`:** shared receipt PDFs and printable unit QR posters. TechVerse receipts now use it too.
- **Worker:** consumer for rent payment results.
- **Public pages:** home (aerial hero with live area counts, latest listings, the verified-vs-agent explanation, events, a temporary event highlight), listings search, listing detail (rooms, video when configured), request basket, request sent, events, QR onboarding, sign-up.
- **Tenant portal:** dashboard (next due date, overdue flag, payments and receipts, documents, updates), rent payment with evidence, receipt PDF.
- **Welcome page:** onboarding status and rejection reasons.
- **Event creators:** their events, create, edit, submit; rejection reasons shown.
- **Housing admin:** overview with counts and stale listings; requests with agent checks and next steps; listings with media, room switches, QR posters and direct verification; the agent registry; the onboarding queue; tenants with overdue flags; event review.

### Verified

- **Tests:** 99 pass. New: 9 TG Housing end-to-end tests on real Postgres, plus 3 document tests.
- **Browser, end to end:**
  - **Request basket:** a visitor picks properties and sends one request. A housing admin is forced through 2FA enrolment, reviews it, checks each property with its source agent, sees it move to "Partially available" automatically, marks the customer contacted, and the full history is recorded.
  - **Onboarding:** an onboarding is approved and the tenant's dashboard opens.
  - **Rent:** the tenant pays with evidence, TG Management verifies, receipt `TGH-RCT-2026-000001` comes back, the next due date moves to 1 February 2027, and the receipt PDF downloads.
  - **Events:** an event is approved and appears on TG Housing and TechVerse.
  - **Access:** a tenant is refused admin and creator pages.
- **Other checks:**
  - every public and tenant page fits at 375 px
  - framing is refused (`X-Frame-Options`)
  - lint, boundaries, typecheck (21 packages) and format pass, and all three apps build

### Fixed along the way

- Quick clicks on "Add to request" overwrote each other.
- The seeded request reference collided with the first real request.
- Hero contrast and card layout on narrow screens.
- Availability checks now default to the property's source agent.
- Invisible space characters in regular expressions are now explicit escapes.

### Not done / known gaps

- Cloudflare Stream video upload and the real payment details are pending (D-045, D-052).
- SMS rent reminders are Phase 2.
- The event-creator screens were covered by tests; in the browser, only the approval side was exercised.

## Checkpoint 4: TechVerse Global + Projects marketplace (2026-12-09)

### Added

- **Public site:** home (universe hero with live products, featured resources, products, events, community call to action, announcements, a temporary event toast), projects, products and product pages, events and event pages, training, services, community, about and contact. The header and footer are shared, and there's a full-screen mobile menu.
- **Marketplace search:** title/topic/code search plus department, level, category, price range, availability and sort filters, all in the URL. It's a plain GET form, so it works without JavaScript, with pages of 12.
- **Purchase flow (spec §44 A):**
  - order (price snapshotted)
  - manual Mobile Money or transfer payment with evidence (type-checked from the file's bytes, stored privately)
  - `payment.submitted` → TG Management pending transaction
  - admin verifies or rejects
  - `payment.verified` or `payment.rejected` → TechVerse:
    - payment and order updated
    - entitlement granted
    - receipt issued
    - customer notified in-app
    - `project.purchased` and `receipt.issued` emitted
    - receipt linked in TG Management
- **Account:** orders with status, rejection reasons, downloads and receipts; an order page with steps and the payment form; receipt PDF; secure `/files/:id` route (entitlement-checked, logged, 404 for everyone else).
- **Content admin:** project list, create and edit forms, private file upload.
- **TG Management:** `/verification` queue (evidence viewer, verify, reject with reason, recent decisions) and a link from the overview.
- **Platform packages:**
  - `platform/storage`: interface, local driver, upload validation, safe keys.
  - `platform/notifications`: every notification logged; in-app delivered immediately.
- **Domain and worker:**
  - **Catalog:** search, orders, payments, downloads, receipts and admin use cases.
  - **Ledger:** verify, reject, verification queue, receipt links.
  - **Events:** projection of approved TG Housing events into TechVerse.
  - **Worker:** all of the above consumers registered.
- **Seed:** idempotent extras (a sample PDF per resource, stored privately; the projection of the published demo event).
- **UI:** `ButtonLink` and `buttonClasses` in `packages/ui`.

### Verified

- **Tests:** 87 pass. New:
  - **Marketplace end to end (13, real Postgres):**
    - search filters, and garbage parameters ignored
    - drafts hidden from the public
    - the full flow, with the receipt linked in Management, the download authorized and logged, and repurchase refused
    - double verification refused; a redelivered event creates no duplicates
    - rejection, then resubmission, then verification
    - wrong amount, missing evidence, someone else's order, a second pending payment, an admin without 2FA and a housing admin: all refused
  - **Storage:** type sniffing, size limits, safe names, keys that can't escape the root.
- **Browser, end to end:**
  - a student searches with filters, opens a resource and buys it
  - submits Mobile Money details with evidence, including a 3 MB file
  - the worker delivers it to the TG Management queue; the evidence opens for the admin; the admin verifies
  - the receipt `TV-RCT-2026-000001` comes back linked to `TGM-TXN-2026-000001`
  - the student sees the notification, downloads the file and gets a correct PDF receipt
  - all public pages return 200, unknown resources 404, and `/admin` redirects a student away
- **Other checks:** lint, boundaries, typecheck (20 packages) and format pass, and all three apps build.

### Fixed along the way

- Mobile overflow on the project page.
- Receipt PDFs crashed on French number spacing; text is now normalised for the PDF fonts.
- Several scripted edits had silently not applied because Prettier had reformatted the files (Next configs, the catalog view policy, the management overview button). The tests caught the policy one. All of them are now applied and checked.

### Not done / known gaps

- R2, an email provider and the real payment details are pending (D-036, D-037).
- No Lighthouse run yet (Checkpoint 7).
- The full TG Management ledger UI is Checkpoint 6.

## Checkpoint 3: Auth & permissions (2026-12-09)

### Added

- **`platform/auth`**: Better Auth 1.7 on our identity schema (D-028), with:
  - argon2id passwords
  - per-app sessions and cookies
  - a membership gate for TG Management
  - lockout after 5 failures
  - a login activity log
  - TOTP 2FA with backup codes
  - password reset
  - `getActor()` and the `actsAs`, `ensure` and `requireRole` helpers
- **Migration `auth_better_auth`**: adds `Account`, `Verification` and `TwoFactor`, moves existing password hashes into `Account`, and grants the app roles access to the new tables.
- **Domain policies** for all six domains (catalog, events, property, tenancy, ledger, ops), exposed as `policies` from each package's `index.ts`.
- **Every-role authorization tests.** Each action runs against 14 actors: public, two customers, a content admin, two tenants, a not-yet-verified onboarding user, two event creators, housing and management admins with and without 2FA, and the worker. Each test asserts the exact allow-list. A deliberate break (ignoring 2FA in the ledger) made them fail.
- **Pages in all three apps:**
  - sign-in, 2FA code, forgot and reset password
  - 2FA enrolment (QR, manual key, backup codes)
  - no-access page and post-sign-in routing by role
  - guarded landing pages for each role: TechVerse `/account`; Housing `/tenant`, `/admin`, `/creator`, `/welcome`; Management `/`
  - TechVerse `/sign-up`, which creates a customer
- **`proxy.ts` per app.** It only checks that a session cookie exists; pages and domain policies make the real decisions.
- **Env templates** in `infra/env/`; each app validates its environment at startup.

### Verified

- **Tests:** 68 pass in total. Highlights:
  - **Auth integration (16, real Postgres):** sign-up roles, Management sign-up disabled, tenant refused by Management with no session created.
  - **Session isolation:** a TechVerse session is useless on Housing; revoked roles and disabled accounts take effect immediately.
  - **Lockout:** locks after 5 failures, and a success resets the counter.
  - **2FA:** the full enrol → sign-in → code flow, with no session before the code.
  - **Policies:** every role, in every domain.
- **Browser, end to end:**
  - Management: a tenant is refused; an admin is forced into 2FA setup, enrols, signs out, and signs back in through the code step.
  - Housing: a tenant who asks for `/admin` lands on "no access", and `/tenant` opens.
  - TechVerse: sign-up creates a customer.
- **Database after the browser runs:** sessions are stamped with the correct app, and every attempt is in `LoginActivity`.
- **Other checks:** lint, boundaries, typecheck (20 packages) and format pass, and all three apps build.

### Known gaps

- Confirming the code during 2FA enrolment is also logged as a sign-in `SUCCESS`. It's harmless noise to refine later.
- Reset emails are not sent yet (D-029), and the IP rate limit is per instance (D-031).
- Playwright E2E and multi-account browser tests in CI come with Checkpoint 7. The flows above were checked by hand in the browser.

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
