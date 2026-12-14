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

### D-012 Money and references (resolved 2026-12-12)

- Amounts are `Decimal(18,2)` plus an ISO currency, defaulting to **XOF**. Contract events carry money as decimal strings, never floats.
- Human-facing references (`TGM-TXN-2026-000812`, `TGH-PAY-…`) come from Postgres sequences. They are unique but **not gap-free**. **Confirm whether receipt numbers must be gap-free for accounting in Benin.**

**Your answer (2026-12-12):** the formats and whole FCFA are fine.

### D-013 Verified records are frozen by the database

Triggers stop verified transactions and rent payments from being edited or deleted. Corrections are new records (`adjustsId` / `adjustsPaymentId`) plus audit entries. See ARCHITECTURE.md → Database.

### D-014 Next.js 16 uses `proxy.ts`

Next.js 16 renamed `middleware.ts` to `proxy.ts`. The session and role guard (Checkpoint 3) will live in each app's `proxy.ts`, with the real checks in domain `policies.ts`.

### D-015 One `HOUSING_ADMIN` role for now (resolved 2026-12-12)

Spec §9 describes housing content administration and tenant/payment administration as separate internal access. The roles enum has a single `HOUSING_ADMIN` for now. **Confirm whether you want two roles (content vs tenants and payments).** This is cheap to split in Checkpoint 3.

**Your answer (2026-12-12):** one housing admin role is enough for TG Housing.

### D-016 Five event creators is a policy, not a database constraint

Spec §9 says "exactly five _initial_" accounts, which implies the number may grow. The limit will be a configurable domain policy (Checkpoint 5), not a database CHECK.

### D-017 Seed data is fictional

Every seeded person, agent, property and price is fictional demo data. Emails use the reserved `example.com` domain. The seed refuses to run when `NODE_ENV=production`. The WhatsApp community link is the real invite you gave (2026-12-12), published.

### D-018 Removed files

The previous repository contents, including the old `AGENTS.md` design note, were deleted on request and remain in git history (commit `da2c8ae`). The one brand rule from that note, **keep the TechVerse gold accent**, is carried into D-019.

## Design direction (from your brief, 2026-12-08)

### D-019 Product identities (resolved 2026-12-12)

- **TechVerse Global: "a universe of tech."** A deep-space canvas where TechVerse is the core and each product (TG Housing, TG Management, TG Arena, TG Secure…) is a body in orbit. The ecosystem-of-products idea becomes literal navigation. The gold accent is kept. Clean sans-serif typography, motion-rich but fast.
- **TG Housing: cinematic real estate rooted in Benin.** Modelled on two references:
  - MotionSites _Villa Tour_: a full-bleed aerial hero with a frosted glass info card ("choose your street").
  - _Zenith Realty_: a calm white listings grid with large photos and a clear process section.

  Re-grounded in Cotonou and coastal Benin: lagoon and Atlantic light, laterite red earth, palm green, warm sand.

- **TG Management: a state-of-the-art operating app.** Dense, calm, keyboard-first (command palette), data before decoration, subtle motion only.

**Your answer (2026-12-12):** the names and logos are good to go.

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

### D-023 Assets restored from the previous repository (resolved 2026-12-12)

- **Logos:** the TechVerse logo and the TG Housing logos are the company's own artwork. The TechVerse emblem was cut out onto transparency. A transparent roofline mark (white and blue) was cut from the TG Housing logo.
- **Photos:** four photos of Cotonou from **Wikimedia Commons**, licensed CC0, CC BY 4.0 and CC BY-SA 4.0, with full credits in `apps/housing/public/assets/photos/credits.json`. Every page that shows a CC BY or CC BY-SA photo **must show the credit**; the hero and the footer do. The images are shown as they are, not altered, which keeps share-alike obligations simple.
- **Nothing loads from MotionSites.** The premium designs were references only (D-020).

**Your answer (2026-12-12):** keep the restored images.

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

### D-029 Password reset emails are logged, not sent (superseded by D-073)

No email provider is chosen yet. Reset requests create a `platform.Notification` (EMAIL, SCHEDULED) but no email is sent. **Choosing an email provider is a paid-service decision for you.** Until then, reset works only through the logged link in development.

### D-030 Email + password only for now (resolved 2026-12-12)

Many users in Benin are phone-first. Better Auth's phone-number plugin can add SMS or WhatsApp sign-in once an SMS provider is chosen (Phase 2). Email verification is **not** required yet: there's no provider to send it.

**Your answer (2026-12-12):** add Google sign-in. Built as D-067; it switches on when the Google keys are set.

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

### D-036 Storage: local private driver now, R2 later (resolved by D-074)

`platform/storage` defines an `ObjectStorage` interface and a local-disk driver (`.storage/`, outside every public folder).

- **Key and type checks:** keys are generated, never user input, and validated so they can't escape the root. Uploads are type-checked from their bytes; the file name and the browser's claimed type are ignored.
- **Upload limits:** files go through server actions (TechVerse 210 MB for admin resources, Housing 12 MB, Management 2 MB). With R2 we switch to presigned direct uploads and signed download URLs.
- **R2 is a paid service and needs your approval.**
- **Resolved 2026-12-14 (D-074):** the R2 driver is built and tested. Uploads still go through the apps' servers rather than presigned browser uploads, so the bucket needs no CORS rules.

### D-037 Payment instructions come from configuration (resolved 2026-12-12)

The spec names no Mobile Money or bank account for TechVerse. The payment page shows `TECHVERSE_PAYMENT_INSTRUCTIONS` and, until that's set, a visible warning. **Please provide the real payment details.** I won't invent numbers.

**Your answer (2026-12-12):** MTN Mobile Money **01 51 32 45 74**, account name **Bamidele Barizaa**, for now; FedaPay later. The order page shows them from `MOMO_NUMBER` and `MOMO_ACCOUNT_NAME`, in the visitor's language. The naira account was answered on 2026-12-13 and built as D-071.

### D-038 Unavailable resources are visible but not purchasable

Spec §5 lists availability/status as a filter, which implies unavailable items can be found. The public can view `AVAILABLE` and `UNAVAILABLE` resources, but only `AVAILABLE` ones can be bought. Drafts and archived resources are content-admin only.

### D-039 TechVerse content reads live in `domain/catalog`

Products, services, courses, community links and announcements are simple published-content reads with no other natural home, so they sit in `catalog/src/content.ts`. Nothing is invented: empty tables show honest empty states.

### D-040 About and Contact copy (resolved 2026-12-12)

- **About** is paraphrased from the spec (§1, §4, §43) and needs your review.
- **Contact** lists the published community links. There's no contact form, because the spec has no entity for contact messages. Do you want one?
- The WhatsApp invite in the seed is an unpublished placeholder. **Please provide the real link.**

**Your answer (2026-12-12):** phone +229 01 51 32 45 74, techverseglobalindustry@gmail.com, "Terrain von Tanto Pharmacy, Cotonou", open 24 hours. Contact shows them (and the footer of both public sites), and About is restructured into who we are, what we do, the ecosystem and academic integrity. ⚑ Check the address wording; I kept it as you wrote it.

### D-041 Receipts are rendered on demand

- **No stored files yet:** receipt PDFs are generated per request from the receipt record (pdf-lib, A4, the fields from spec §23), and `receipt.issued` carries `storageKey: null`.
- **When storage is approved:** the worker's `receipt-pdf` job will store immutable copies.
- **Transaction reference:** the receipt currently reads it from the `payment.verified` event. It should be stored on the receipt in Checkpoint 6.

### D-042 Rejected payments return the order to "awaiting payment"

After a rejection, the order goes back to `PENDING_PAYMENT` with the reason shown, so the customer can submit corrected details. The rejected payment row is kept.

### D-043 Search is case-insensitive substring matching

Search uses `ILIKE`-style matching on title, description, tags and code, with every filter in the URL and pages of 12. It works without JavaScript and is fine for thousands of resources. Postgres full-text search can come later if needed.

### D-044 Projected events are highlighted until they start, or at most 3 days (resolved 2026-12-12)

Approved TG Housing events appear on TechVerse with a temporary home-page highlight: a small toast, shown once per browser session. Tell me if you want a different window.

## TG Housing (Checkpoint 5, 2026-12-09)

**Your answer (2026-12-12):** fine as built.

### D-045 Listing video through a streaming service ⚑

Listings store a Cloudflare Stream video ID, never a raw MP4 (CLAUDE.md §2). Playback uses the adaptive stream and its thumbnail as the poster, and works only when `STREAM_CUSTOMER_CODE` is set. Until then, listings show photos or the honest placeholder. **Cloudflare Stream (or Bunny Stream) is a paid service and needs your approval.** Uploading videos to it from the admin screen comes after approval; for now staff paste the video ID.

### D-046 New `platform/documents` package

Receipts (TechVerse and TG Housing) and unit QR posters share one PDF package, so each app doesn't keep its own renderer. It isn't in the original layout, but it's infrastructure with no business rules, so it belongs in `platform`.

### D-047 The request basket lives in the visitor's browser (resolved 2026-12-12)

- **No account needed:** visitors choose up to five properties (spec §10) and send them as one request. The basket is kept in the browser until then.
- **No public status page:** request references are sequential and therefore guessable. Staff contact the customer the way they chose, and signed-in customers can see their own requests. **Tell me if you want a tracking link instead.**

**Your answer (2026-12-12):** fine as built.

### D-048 Agent listings: publishing is the approval, "unconfirmed" until verified

- **Approval:** only housing admins create listings, so publishing an agent-supplied listing is the approval (spec §39). It still shows "Agent listing · unconfirmed" until staff record a direct check, and the page explains that availability is confirmed when someone asks.
- **Reset on change:** changing a listing's source resets its verification.
- **Checks:** every check records who, when, through which agent and the result, and updates the "last checked" time (spec §36).

### D-049 QR onboarding: account first, role last

Scanning a QR code identifies the unit. The person creates an account and sends their details, but gets **no tenant role and no tenancy** until a housing admin verifies them (spec §13, §44 C). Approval creates the active tenancy, grants the TG Housing `TENANT` role, and marks the room occupied, all in one transaction. A unit can have only one active tenancy. Re-issuing a unit's QR code invalidates the old poster.

### D-050 Rent due dates (resolved 2026-12-12)

Tenancies have a due day (1–28). When a payment is verified, the next due date moves to the first due day after the end of the paid period. Partial payments and arrears balances aren't modelled yet. **Confirm whether rent is always paid by full month.** Overdue tenancies are flagged in admin; reminders run from the next due date (D-064).

**Your answer (2026-12-12):** rent is monthly and depends on when the tenant moved in; tenants may pay several months in advance; no partial payments. **Built:** the tenant picks 1–12 whole months; the server sets the period (from the next due date) and the amount (rent × months), never the browser. Only one payment can await verification at a time. When an admin approves an _existing_ tenant's onboarding, they can set the next rent date, so people who've already paid aren't shown as overdue. ⚑ Twelve months is my cap; tell me if it should be different.

### D-051 Event approval publishes in one step

"Approve & publish" sets the event to published, records who approved it and when, emits `event.approved` to TechVerse, and highlights it for up to 3 days (never past its start). Rejection requires a reason, which the creator sees; editing a rejected event turns it back into a draft. Country "Other" is stored as `ZZ`.

### D-052 TG Housing payment details come from configuration (resolved 2026-12-12)

The rent payment page shows `HOUSING_PAYMENT_INSTRUCTIONS`. **Please provide TG Housing's real Mobile Money or bank details.**

**Your answer (2026-12-12):** same details as TechVerse (D-037).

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
  - **Only one reminder when overdue.** The spec says "overdue notification" (singular), so no repeats. Confirmed by you on 2026-12-12.
  - **Missed days send only the latest reminder.** If the job misses a day (worker down), the tenant gets the stage that applies today, not a burst of old ones.
  - **Pending payments pause reminders.** No reminders while a payment is awaiting verification. If that payment is rejected, they resume.
  - **Daytime only.** Nothing goes out before 08:00 Benin time, so a future SMS never arrives at night.
- **Never twice:** the notification log's unique key (type, tenancy, channel, the stage's day) means a re-run or a second worker never sends a reminder twice (tested, including two runs at once).
- **Channel:**
  - **Today:** in-app. It's shown on the tenant dashboard, and housing admins see the log (recipient, stage, channel, time, result) on the Tenants page.
  - **SMS later:** `sendDueRentReminders` already takes a channel list. When a provider is approved, add `"SMS"`, which creates a scheduled entry addressed to the tenant's phone, plus a sender that delivers through the `NotificationChannelAdapter` and records the result.

### D-065 Production blockers that need a service (resolved by D-073 and D-074)

Two Phase 1 features depend on services not yet approved:

- **Uploads in production (D-036):** the local-disk storage driver can't run on Vercel, whose disk is temporary.
- **Password-reset emails (D-029):** they're logged, not sent.

Both are listed in `infra/DEPLOY.md` under "Before the first deploy".

## Your answers to the launch list (2026-12-12)

### D-066 Staff accounts: admins add each other; a script creates the first one

**Your answer:** there's no overall admin, any admin can do anything, and an admin should be able to create the others. The first admin is Captaink.

- **Team pages:** each app has one. TG Management admins add management admins; TG Housing admins add housing admins and event creators; TechVerse content admins add content admins. Rules live in a new domain package, `packages/domain/staff`, because staff access belongs to no existing domain and auth can't write audit entries. This is a small structural addition: flag it if you'd rather not have it.
- **How someone gets in:** the admin types a name and email and gets a one-time set-password link (valid 48 hours) to send, with a "Send on WhatsApp" button. No email service is needed. The same button makes a password-reset link for a staff member who's locked out. A new password never turns off two-factor, so a link alone never opens an admin account.
- **Guard rails:** nobody can remove themselves; the last admin of an app can't be removed; removal ends their sessions at once; every add, removal and link is in the audit log. There's no cap on the number of admins. Event creators are capped at five (spec §9, D-016).
- **First admin:** `pnpm --filter @techverse/worker bootstrap` (see `infra/DEPLOY.md`) creates the businesses and categories, the WhatsApp link and the first admin, who gets all three admin roles. It refuses to run once TG Management has an admin. Captaink's email is passed when it's run, not stored in the repository.

### D-067 Google sign-in for customers and tenants

**Your answer:** add Google sign-in.

- TechVerse and TG Housing show "Continue with Google" once `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. TG Management doesn't offer it.
- **Admins can't use it.** A Google sign-in skips the authenticator code, so anyone whose role needs 2FA (housing and management admins) is refused a Google session and told to use password and code. Adding someone to an admin role also ends any Google session they already had. Both are tested.
- A Google account with the same email as an existing account joins that account.
- ⚑ **Needs you:** a Google Cloud OAuth client (free). Until the keys are set, nothing changes. The flow itself can only be tested end to end with real keys.

### D-068 English and French

**Your request:** the website in English and French, with a toggle at the top.

- **Where:** every public page, sign-in screen, customer account, tenant dashboard, rent payment, QR onboarding and error page of TechVerse Global and TG Housing has an EN | FR switch in the header. The choice is remembered for a year.
- **First visit:** the browser's language decides; if it's neither English nor French, the site starts in French (Benin).
- **Everywhere, since 2026-12-13 (your answer):** the switch is on every screen of all three products, staff screens included: TG Management, the housing admin, the TechVerse content admin, event creators, and every sign-in screen. Status labels, the Team page and the shared components follow the language too.
- **Still as written:** text that people type in (listing titles, project descriptions, comments, rejection reasons) shows as written. PDF receipts and report exports are still in English. ⚑ Say if you want them in French too.
- **Notifications** (rent reminders, payment and event updates) are written in both languages and sent in the person's language. The choice is saved on their account when they use the switch, or at sign-in if they never chose. Anyone with no saved language gets French.
- **URLs don't change by language**, so pages render per request instead of from a cache. That's simpler, but French pages don't get their own search-engine URLs. Separate `/fr/…` URLs can come later if search matters.
- **French wording:** I wrote it. You said you don't have a French reviewer, so it stays as is; any correction is a one-line change in `apps/*/i18n/messages.ts`.

### D-069 Starting businesses and categories

**Your answer:** you're not sure how to set these up. So the first run creates **TechVerse Global** and **TG Housing**, plus common categories. Income: rent, project/resource sales, training, services, other. Expenses: utilities, internet, repairs, transport, equipment, staff costs, marketing, other. Admins rename, add or deactivate them on the Businesses page as real use shows what you need. Rent and project sales must stay, because payments from the two sites are filed under them.

### D-070 Existing tenants and listings are entered in the app

**Your answer:** TG Housing staff enter listings, and admins set up existing tenants once accounts are ready. Both already work in the admin area. Existing tenants go through the same QR onboarding as new ones; on approval the admin enters their start date, rent, due day and **when their next rent is due**, so they aren't shown as overdue.

### Still open from your answers

- **Overdue reminders (D-064), answered 2026-12-12:** keep the single overdue notice the day after the due date, alongside the 10, 5 and 3-day and due-day reminders.
- **Naira account (D-037):** answered 2026-12-13, built as D-071.

## Your answers, 2026-12-13

### D-071 Paying in naira

**Your answer:** prices stay in FCFA; payers in Nigeria see the naira equivalent and transfer it to TechVerse Global's Nigerian account (Jaiz Bank plc, 0017520302, Yasir Alabi Yekeen). Benin payments go to MTN MoMo 01 51 32 45 74 (Bamidele Barizaa).

- **The rate is set by TG Management admins**, on the Businesses page ("Naira rate": naira per FCFA). Each change is a new row; the history is kept and the database role can't edit or delete it. The rate goes to TechVerse and TG Housing as the `exchange-rate.set` contract, through the outbox. ⚑ I chose an admin-set rate over a live exchange-rate feed: it's free, it doesn't depend on another service, and you decide the rate you accept. A live feed can come later if you want it.
- **What payers see:** the order page (TechVerse) and the rent page (TG Housing) show "Send ₦X" with the Nigerian account, the rate and its date. The naira amount is rounded **up** to a whole naira, so you never receive less than the price.
- **What's checked:** the payer says which account they paid into and how much naira they sent. The server refuses less than the price at today's rate, with the right amount in the message.
- **What's recorded:** the payment and the TG Management transaction keep the FCFA amount owed **and** the naira sent and the rate used. The verifier sees all three, and the ledger and reports stay in FCFA. Database checks keep the three naira fields all-or-none.
- **No rate set:** the naira option is hidden on both sites.
- Account details come from `NAIRA_BANK_NAME`, `NAIRA_ACCOUNT_NUMBER` and `NAIRA_ACCOUNT_NAME` (both apps), like the MoMo details.

### D-072 Browser tests with several accounts

`pnpm e2e` (Playwright, `packages/testing/e2e`) runs against the three running apps with the seed data. It signs in as a customer, a tenant, an event creator, a content admin and admins without 2FA, and checks:

- signed-out visitors are sent to sign-in
- customers can't see another customer's order or receipt, and can't open the admin or TG Management
- tenants can't open staff areas or another tenant's receipt
- event creators reach events only
- admins must turn on 2FA before any admin screen
- the language switch works and is remembered on every sign-in screen

It uses the Chrome already installed (no browser download). Each test signs in as a different address so the real sign-in rate limit (D-031) doesn't block the suite.

### D-066 addendum: what the staff package is

You asked what `packages/domain/staff` is. It's the code behind the **Team** pages: adding and removing staff, the set-password links, and the rules (equal admins, can't remove yourself, never zero admins, five event creators at most). It sits next to the other business-rule packages (ledger, tenancy, …) instead of inside an app, so all three apps share one tested set of rules. You don't need to do anything with it.

### D-073 Password-reset emails through Gmail until the domain exists

**Your answer (2026-12-13):** you can't buy the domain yet, so emails go through the TechVerse Gmail account (techverseglobalindustry@gmail.com) for now.

- **How:** one SMTP sender (`platform/notifications`, nodemailer) set by `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` and `MAIL_FROM` in each app. Gmail needs 2-step verification and an **app password**; you paste it into the settings yourself.
- **Switching later:** Resend and Postmark offer SMTP too, so moving to `no-reply@techverseglobal.com` is a settings change, not code.
- **What's sent:** the reset link in the person's language (their saved language, else French), valid 30 minutes, usable once.
- **What's logged:** every reset is in the notification log as SENT or FAILED with the provider's answer. The link itself is never stored. The visitor sees the same message whether or not the email exists or the send worked.
- **Limits:** Gmail allows about 500 emails a day, which is plenty for password resets. Mail from a Gmail address can land in spam more often than mail from your own domain.
- **No password set:** emails are only logged, as before (D-029). Admins can still make reset links from the Team pages.
- ⚑ **Needs you:** the Gmail app password, in `.env.local` locally and in each Vercel project. Not in chat.

## Launch services, 2026-12-14

### D-074 Cloudflare R2 storage driver (2026-12-14)

- `platform/storage` gains `createR2Storage` (S3 API signed with `aws4fetch`). Each app, and the seed, uses R2 when all four `R2_*` settings are present, and local disk otherwise.
- The bucket stays private. Files are uploaded by the apps' servers, never straight from the browser, so the bucket has **no CORS rules**. That is the tightest setting. Reads go through the existing authorization routes; project downloads use a signed link capped at 15 minutes.
- Uploads use `If-None-Match: *`, so an existing object is never overwritten, the same as the local driver.
- Verified live against `techverse-staging`: round trip, overwrite refused (412), signed link 200, unsigned request refused, delete.

### D-075 Neon free plan + nightly backup to R2 (2026-12-14)

- **Database host:** Neon free plan, Frankfurt, PostgreSQL 18. Two branches: `production` (default) and `staging`. Migrations go to staging first, then production.
- **Gap:** the free plan only rewinds 6 hours, not the point-in-time recovery CLAUDE.md asks for. Covered by `.github/workflows/db-backup.yml`: a full `pg_dump` of production every night at 02:30 Benin time, uploaded to the private `techverse-backups` bucket with its own key, limited to that bucket. Copies are kept 30 days (bucket lifecycle rule).
- **Restore test:** run the workflow by hand with _restore_test_ ticked; it restores that copy into **staging** (wiping staging) and checks the tables came back. First run 2026-12-14: **PASS**, 65 tables, 2 min 16 s (drill log in `infra/RUNBOOK.md`).
- **Credentials:** the owner password was reset after it appeared in a chat transcript (2026-12-14). Owner connections live only in the private `.env` and GitHub secrets, never in the apps.
- ⚑ **Revisit:** a paid Neon plan gives real point-in-time recovery once there is revenue; then the nightly copy becomes the second line of defence.

### D-076 The worker runs on GitHub Actions for now (2026-12-14)

**Your answer:** no budget yet for a paid worker host ($5–7 a month).

- **How:** `.github/workflows/worker.yml` runs one worker pass every 10 minutes (`pnpm --filter @techverse/worker pass`, the new `--once` mode): it runs the housing snapshot and rent reminders, empties the outbox, then exits. The repository is public, so GitHub's runners cost nothing. A pass can also be started by hand (Actions → Worker → Run workflow).
- **Trade-off:** a payment reaches TG Management, and a verification gets back to the payer, within about 10 minutes instead of seconds. GitHub can delay scheduled runs by several minutes when busy, so 15–20 minutes at worst. Reminders and the naira rate aren't affected in practice.
- **Safety:** passes never overlap (one `concurrency` group), and delivery was already idempotent. The pass uses the `worker` login (`tv_worker` only), stored as the `WORKER_DATABASE_URL` repository secret.
- **Public logs:** this repository's Actions logs are public. With `WORKER_PUBLIC_LOGS=1` the worker logs counts, event types and IDs only; error messages stay in the database (`OutboxEvent.lastError`).
- ⚑ **GitHub's rules:** Actions are meant for building, testing and deploying a project. A short scheduled job like this is common, but running a production service there is a grey area GitHub could restrict. **Move to an always-on host when there's money** (no code change: `pnpm --filter @techverse/worker start` with the same setting, then delete the workflow).
- ⚑ **Inactivity:** GitHub pauses scheduled workflows in a public repository after 60 days with no commits. Any push, or re-enabling the workflow, restarts it.
- **Second admin:** on 2026-12-14 cxdemxn@gmail.com was added as an admin of all three apps by a one-off owner script (audit action `staff.added`, actor `system:owner-script`), because nobody could sign in yet to use the Team page. Everyone else is added from the Team pages.
