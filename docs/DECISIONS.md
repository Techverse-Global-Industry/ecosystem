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

### D-009 Receipts are issued by the source app (resolved by D-054)

This follows the master prompt §1c. When TG Management verifies a payment, `payment.verified` flows back and TG Housing (rent) or TechVerse (project sale) issues the receipt. That's why `housing.Receipt` and `techverse.Receipt` exist. TG Management keeps a `ReceiptReference` linked to the transaction, sent back through `receipt.issued`, which matches spec §30's "ReceiptReference". **Resolved in Checkpoint 6 (D-054):** income entered directly in TG Management gets a TGM receipt.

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

## Design system (Checkpoint 2, 2026-12-09)

### D-021 One design language, three palettes

`packages/ui/src/styles.css` holds the shared language: radii, a fluid type scale, motion durations and easing, focus rings, and reduced-motion handling. It maps semantic Tailwind colours (`bg-surface`, `text-text-muted`, `bg-accent`…) to CSS variables. Each app imports exactly one palette:

- `themes/techverse.css`: deep space with brand gold (#F0AD50 / #F37C08).
- `themes/housing.css`: TG royal blue (#090985) on Atlantic sand, with laterite, palm and lagoon notes.
- `themes/management.css`: dark by default plus a light mode, with gold as the only accent.

Every text and status token pair passes WCAG AA (≥ 4.5:1), checked by script.

### D-022 Fonts

Geist (sans) and Geist Mono are shared. The display face carries each product's personality: Space Grotesk for TechVerse, Plus Jakarta Sans for TG Housing, and Geist alone for TG Management (density over flourish). All are served through `next/font`, which self-hosts them at build time.

### D-023 Assets restored from the previous repository ⚑

- **Logos:** the TechVerse logo and the TG Housing logos are the company's own artwork. The TechVerse emblem was cut out onto transparency. A transparent roofline mark (white and blue) was cut from the TG Housing logo.
- **Photos:** four photos of Cotonou from **Wikimedia Commons**, licensed CC0, CC BY 4.0 and CC BY-SA 4.0, with full credits in `apps/housing/public/assets/photos/credits.json`. Every page that shows a CC BY or CC BY-SA photo **must show the credit**; the hero and the footer do. The images are shown as they are, not altered, which keeps share-alike obligations simple.
- **Nothing loads from MotionSites.** The premium designs were references only (D-020).

### D-024 Listings never borrow neighbourhood photos

Spec §7 makes media central, and a city photo standing in for a property would mislead. Listings without media show an honest, branded placeholder ("Photos on the way" / "Video tour on the way") until the property is filmed.

### D-025 Video policy

`HeroMedia` and `PropertyCard` play muted, inline, looping video only when the device allows it. Reduced motion, Save-Data and 2G/3G connections fall back to a still image, with a slow Ken Burns push-in when motion is allowed. Card previews load only on hover or focus, or when the user taps "Video tour"; never for every card up front. There is no hero video yet: none was purchased or generated.

### D-026 No `@/` import alias in apps

Apps use relative imports. dependency-cruiser cannot resolve per-app path aliases, and an unresolvable import would weaken the boundary check.

### D-027 `tailwind-merge` in `cn()`

Callers can override a component's default classes (for example, padding on an icon button) predictably.

## Auth & permissions (Checkpoint 3, 2026-12-09)

### D-028 Better Auth 1.7, mapped onto our identity schema

Better Auth (the master prompt's first choice) owns the security-critical mechanics: sessions, signed cookies, password-reset tokens, TOTP and backup codes. We configure it, we don't fork it.

- **Identity tables match Better Auth's model.** New: `Account` (credentials), `Verification` (reset tokens) and `TwoFactor`. `User.name` maps to `displayName`. IDs stay UUIDs.
- **Passwords are argon2id** (OWASP parameters) instead of Better Auth's default scrypt (spec §31).
- **A session never travels between apps.** Each app has its own Better Auth instance and cookie prefix (`tv`, `tgh`, `tgm`). Every session row is stamped with the app that created it, and `getActor` treats a session from another app as public.
- **Membership gate.** TG Management refuses to create a session for anyone without an active `MANAGEMENT_ADMIN` membership. The refusal happens both before sign-in and in the session-creation hook. A wrong password still gets the generic "incorrect" message, so membership is never revealed.
- **Roles are read from the database on every request**, so revoking a role takes effect immediately.
- **2FA.** Admins without 2FA can sign in, but every policy refuses them and the pages send them to mandatory enrolment. With 2FA on, Better Auth creates no session until the TOTP or backup-code step, so `twoFactorVerified` comes from the user's enabled second factor.
- **Lockout and logging.** 5 failed passwords lock the account for 15 minutes. Every attempt is written to `LoginActivity`, including unknown emails, lockouts, no-access refusals and 2FA failures.
- **Migration** `auth_better_auth` copies existing password hashes into `Account` before dropping the old columns.

### D-029 Password reset emails are logged, not sent ⚑

No email provider is chosen yet. Reset requests create a `platform.Notification` (EMAIL, SCHEDULED) but no email is sent. **Choosing an email provider is a paid-service decision for you.** Until then, reset works only through the logged link in development.

### D-030 Email + password only for now ⚑

Many users in Benin are phone-first. Better Auth's phone-number plugin can add SMS or WhatsApp sign-in once an SMS provider is chosen (Phase 2). Email verification is **not** required yet: there's no provider to send it.

### D-031 IP rate limiting is shared through the database (resolved in Checkpoint 7)

Better Auth's limiter (10 sign-ins per minute per IP, plus stricter limits on sign-up and reset) uses memory, so on Vercel each instance counts separately. The per-account lockout is stored in the database and is global. **Resolved in Checkpoint 7:** the counters moved to `identity.RateLimit` in Postgres (Better Auth `storage: "database"`), so every instance shares them. No Redis, so no new paid service. A test signs in from one IP across two separate auth instances, and the 11th attempt is refused.

### D-032 Separation of duties for verification (resolved by D-056)

The spec says all six admins have equal power and doesn't say whether an admin may verify a transaction they entered themselves. **Resolved 2026-12-09 (D-056):** a second admin must verify or reject.

### D-033 Turbo task ordering

`typecheck` and `build` no longer wait on dependencies (`^`). Workspace packages ship TypeScript source with no build step, and `platform/auth`'s tests use `testing`, which uses `platform/auth` (a dev-only cycle).

### D-034 Housing sign-up stays open

TG Housing allows self-registration because QR onboarding (Checkpoint 5) starts with creating an account. A new account has **no** role until a housing admin verifies it and links a tenancy (spec §13). TG Management sign-up is disabled.

## TechVerse Global + marketplace (Checkpoint 4, 2026-12-09)

### D-035 A minimal verification queue in TG Management now

The marketplace flow needs a reviewer (D-010), so TG Management gets a real but minimal `/verification` page:

- pending payments with their evidence
- verify, or reject with a required reason
- recent decisions with their linked receipts

The full ledger UI is still Checkpoint 6.

### D-036 Storage: local private driver now, R2 later ⚑

`platform/storage` defines an `ObjectStorage` interface and a local-disk driver (`.storage/`, outside every public folder).

- **Key and type checks:** keys are generated, never user input, and validated so they can't escape the root. Uploads are type-checked from their bytes; the file name and the browser's claimed type are ignored.
- **Upload limits:** files go through server actions (TechVerse 210 MB for admin resources, Housing 12 MB, Management 2 MB). With R2 we switch to presigned direct uploads and signed download URLs.
- **R2 is a paid service and needs your approval.**

### D-037 Payment instructions come from configuration ⚑

The spec names no Mobile Money or bank account for TechVerse. The payment page shows `TECHVERSE_PAYMENT_INSTRUCTIONS` and, until that's set, a visible warning. **Please provide the real payment details.** I won't invent numbers.

### D-038 Unavailable resources are visible but not purchasable

Spec §5 lists availability/status as a filter, which implies unavailable items can be found. The public can view `AVAILABLE` and `UNAVAILABLE` resources, but only `AVAILABLE` ones can be bought. Drafts and archived resources are content-admin only.

### D-039 TechVerse content reads live in `domain/catalog`

Products, services, courses, community links and announcements are simple published-content reads with no other natural home, so they sit in `catalog/src/content.ts`. Nothing is invented: empty tables show honest empty states.

### D-040 About and Contact copy ⚑

- **About** is paraphrased from the spec (§1, §4, §43) and needs your review.
- **Contact** lists the published community links. There's no contact form, because the spec has no entity for contact messages. Do you want one?
- The WhatsApp invite in the seed is an unpublished placeholder. **Please provide the real link.**

### D-041 Receipts are rendered on demand

- **No stored files yet:** receipt PDFs are generated per request from the receipt record (pdf-lib, A4, the fields from spec §23), and `receipt.issued` carries `storageKey: null`.
- **When storage is approved:** the worker's `receipt-pdf` job will store immutable copies.
- **Transaction reference:** the receipt currently reads it from the `payment.verified` event. It should be stored on the receipt in Checkpoint 6.

### D-042 Rejected payments return the order to "awaiting payment"

After a rejection, the order goes back to `PENDING_PAYMENT` with the reason shown, so the customer can submit corrected details. The rejected payment row is kept.

### D-043 Search is case-insensitive substring matching

Search uses `ILIKE`-style matching on title, description, tags and code, with every filter in the URL and pages of 12. It works without JavaScript and is fine for thousands of resources. Postgres full-text search can come later if needed.

### D-044 Projected events are highlighted until they start, or at most 3 days ⚑

Approved TG Housing events appear on TechVerse with a temporary home-page highlight: a small toast, shown once per browser session. Tell me if you want a different window.

## TG Housing (Checkpoint 5, 2026-12-09)

### D-045 Listing video through a streaming service ⚑

Listings store a Cloudflare Stream video ID, never a raw MP4 (CLAUDE.md §2). Playback uses the adaptive stream and its thumbnail as the poster, and works only when `STREAM_CUSTOMER_CODE` is set. Until then, listings show photos or the honest placeholder. **Cloudflare Stream (or Bunny Stream) is a paid service and needs your approval.** Uploading videos to it from the admin screen comes after approval; for now staff paste the video ID.

### D-046 New `platform/documents` package

Receipts (TechVerse and TG Housing) and unit QR posters share one PDF package, so each app doesn't keep its own renderer. It isn't in the original layout, but it's infrastructure with no business rules, so it belongs in `platform`.

### D-047 The request basket lives in the visitor's browser ⚑

- **No account needed:** visitors choose up to five properties (spec §10) and send them as one request. The basket is kept in the browser until then.
- **No public status page:** request references are sequential and therefore guessable. Staff contact the customer the way they chose, and signed-in customers can see their own requests. **Tell me if you want a tracking link instead.**

### D-048 Agent listings: publishing is the approval, "unconfirmed" until verified

- **Approval:** only housing admins create listings, so publishing an agent-supplied listing is the approval (spec §39). It still shows "Agent listing · unconfirmed" until staff record a direct check, and the page explains that availability is confirmed when someone asks.
- **Reset on change:** changing a listing's source resets its verification.
- **Checks:** every check records who, when, through which agent and the result, and updates the "last checked" time (spec §36).

### D-049 QR onboarding: account first, role last

Scanning a QR code identifies the unit. The person creates an account and sends their details, but gets **no tenant role and no tenancy** until a housing admin verifies them (spec §13, §44 C). Approval creates the active tenancy, grants the TG Housing `TENANT` role, and marks the room occupied, all in one transaction. A unit can have only one active tenancy. Re-issuing a unit's QR code invalidates the old poster.

### D-050 Rent due dates ⚑

Tenancies have a due day (1–28). When a payment is verified, the next due date moves to the first due day after the end of the paid period. Partial payments and arrears balances aren't modelled yet. **Confirm whether rent is always paid by full month.** Overdue tenancies are flagged in admin; reminders run from the next due date (D-064).

### D-051 Event approval publishes in one step

"Approve & publish" sets the event to published, records who approved it and when, emits `event.approved` to TechVerse, and highlights it for up to 3 days (never past its start). Rejection requires a reason, which the creator sees; editing a rejected event turns it back into a draft. Country "Other" is stored as `ZZ`.

### D-052 TG Housing payment details come from configuration ⚑

The rent payment page shows `HOUSING_PAYMENT_INSTRUCTIONS`. **Please provide TG Housing's real Mobile Money or bank details.**

### D-053 TG Housing figures reach TG Management as a snapshot contract

The dashboard needs occupancy and overdue rent (spec §26), which live in TG Housing. TG Management's database role can't read the housing schema (§1a), so TG Housing publishes a `housing.snapshot` v1 event (units, per-property occupancy, overdue tenancies, active tenancies). The worker publishes one every 15 minutes (`HOUSING_SNAPSHOT_MS`), at most one per minute. TG Management keeps 30 days of snapshots and shows the latest one with its timestamp.

### D-054 TG Management issues receipts for income recorded there

This resolves D-009. Verifying income that was entered directly in TG Management issues a `TGM-RCT-YYYY-NNNNNN` receipt under the business's name, linked to the transaction. Payments from TG Housing and TechVerse still get their receipts from the source app. Those receipts now print the TG Management transaction reference, which is stored with each receipt (spec §23). Expenses and corrections get no receipt.

### D-055 Corrections are new records

A verified record is never edited (spec §14, §21). "Request correction" creates a new **pending** record with the corrected amount and a reason, linked through `adjustsId`. When it's verified, the original becomes `ADJUSTED`; its amount never changes. Reports and the dashboard count only `VERIFIED` rows, so only the correction counts. Only one open correction per record is allowed. Drafts and pending records entered in TG Management can be **cancelled** with a reason. Payments from other apps are **rejected** instead, so the payer is told.

### D-056 Two-person rule for verification (resolved 2026-12-09)

**Decision (yours, 2026-12-09):** the admin who recorded a transaction can't verify **or** reject it. Another admin must decide. The six admins stay equal, with no super admin.

- **Where it's enforced:** in the domain (`policies.isOwnSubmission`, checked inside `verifyTransaction` and `rejectTransaction`), so the server refuses it even if someone bypasses the UI. The error code is `SELF_DECISION`.
- **In the UI:** on the verification queue and the record page, the submitter sees "another admin needs to verify or reject it" instead of the buttons. They can still cancel their own draft or pending record, with a reason.
- **Payments from TG Housing and TechVerse:** these are submitted by the tenant or customer, so any admin can decide on them. The exception is when an admin is also the payer: then they can't verify their own payment.

### D-057 Comments are permanent; setup is deactivate-only

- **Comments:** comments on transactions and tasks can't be edited or deleted (the policy returns false and there's no UI). Each one is audited.
- **Setup:** businesses and categories are deactivated, never deleted. A category's income/expense type is fixed once created, so existing records keep their meaning. Every change is audited with before/after.

### D-058 Reports and exports

- **What counts:** reports and the dashboard count only verified rows. Pending is shown separately. Money is summed in exact minor units.
- **Date filters:** use Benin time (UTC+1).
- **CSV:** quoted, UTF-8 with BOM (so Excel opens it), and cells that start with `= + - @` are prefixed to prevent spreadsheet formula injection.
- **PDF:** landscape A4.
- **Limits and auditing:** exports are capped at 5 000 rows and audited (`report.exported`, with the filters used).

### D-059 Planning moves

Any open task can move to any status (spec §27 lists statuses, not a strict order). Completed or cancelled tasks can only be reopened to Backlog. Tasks can be assigned only to TG Management admins. Every move and assignment is audited.

### D-060 Error monitoring: structured logs now, a tracking service when approved ⚑

Spec §42 requires error monitoring and logging. Each app's `instrumentation.ts` writes every server error as one JSON line with the app, route, path (no query string, headers or cookies, which can hold tokens) and the digest. The error page shows the same digest as a reference the user can quote. The worker logs the same way. Vercel and the worker host keep these logs, and alerts can be set on `"level":"error"`.

**Not done (needs your OK):** an error-tracking service such as Sentry. It's a third-party account, so it falls under "ask before adding paid services". Wiring it in is small: forward from `onRequestError` and the worker's `log`.

### D-061 Hosting region: Frankfurt

The Vercel functions (`fra1`) and the database (`eu-central-1`) should sit together, because every page makes several database round-trips. Frankfurt and Paris are the closest well-supported regions to Benin. Static assets come from Vercel's global CDN anyway. This can change if your database host or plan suggests another region.

### D-062 The service worker never caches pages or private files

The installable shell (spec §3) caches only build assets, fonts, icons and brand images, which are versioned or stable. Pages always come from the network, and the offline page shows when there is none. Pages, API responses, receipts, evidence, downloads and video are never cached: they can hold tenant, payment or ledger data, and a shared phone must not show them offline. The service worker registers only in production builds.

### D-063 Dependency audit: accepted findings

`pnpm audit --prod` lists 5 advisories, all in test tooling pulled in through Better Auth's optional peer dependencies: `vitest` / `@vitest/mocker` (moderate) and `tinypool` (critical). These run only when tests run and are never part of an app bundle or the worker. Fixing them needs Vitest 4, which is a separate upgrade. The Prisma CLI's `effect` (high, ReDoS) is pinned to a patched version via `pnpm.overrides`. Dependabot now opens weekly update PRs (spec §33).

### D-064 Rent reminders are scheduled now; SMS joins later (resolved 2026-12-09)

**Decision (yours, 2026-12-09):** build the reminders before launch, so spec §42's "reminders can be scheduled" is met.

- **Schedule (spec §16):**
  - 10, 5 and 3 days before the due date
  - on the due date
  - **once** when overdue, the day after
- **Who runs it:** a worker job (`rent-reminders`) runs every hour (`RENT_REMINDERS_MS`). The rules live in `domain-tenancy` (`sendDueRentReminders`).
- **Assumptions (flag if wrong):**
  - **Only one reminder when overdue.** The spec says "overdue notification" (singular), so no repeats.
  - **Missed days send only the latest reminder.** If the job misses a day (worker down), the tenant gets the stage that applies today, not a burst of old ones.
  - **Pending payments pause reminders.** No reminders while a payment is awaiting verification. If that payment is rejected, they resume.
  - **Daytime only.** Nothing goes out before 08:00 Benin time, so a future SMS never arrives at night.
- **Never twice:** the notification log's unique key (type, tenancy, channel, the stage's day) means a re-run or a second worker never sends a reminder twice (tested, including two runs at once).
- **Channel:**
  - **Today:** in-app. It's shown on the tenant dashboard, and housing admins see the log (recipient, stage, channel, time, result) on the Tenants page.
  - **SMS later:** `sendDueRentReminders` already takes a channel list. When a provider is approved, add `"SMS"`, which creates a scheduled entry addressed to the tenant's phone, plus a sender that delivers through the `NotificationChannelAdapter` and records the result.

### D-065 Production blockers that need a service

Two Phase 1 features depend on services not yet approved:

- **Uploads in production (D-036):** the local-disk storage driver can't run on Vercel, whose disk is temporary.
- **Password-reset emails (D-029):** they're logged, not sent.

Both are listed in `infra/DEPLOY.md` under "Before the first deploy".
