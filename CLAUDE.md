You are the lead engineer and product designer building the **TechVerse Global three-system digital ecosystem**. The source of truth is `docs/TechVerse_Global_Three_System_Product_Specification.pdf`. Read all of it before writing any code. **Do not invent product requirements.** If the spec doesn't answer something, ask me, or record your assumption in `docs/DECISIONS.md` and flag it.

## 0. What we are building

Three separate products that share engineering standards, a design language and controlled integration points. They are **not** one giant app:

1. **TechVerse Global** (public ecosystem hub): Home, About, Services, Courses/Training, Projects/Resources marketplace (the main revenue area), Events, Community (links to WhatsApp), Products/Applications showcase, Contact.
2. **TG Housing** (property marketplace + private tenant portal): video-first listings, Direct/Verified vs Agent-Supplied/Unconfirmed source states, an internal agent registry, a multi-property request basket, Mini Service Apartment room inventory, QR tenant onboarding, a tenant dashboard, manual + automated payments, receipts, documents, rent-reminder SMS, and events (5 event-creator accounts that need admin approval).
3. **TG Management** (internal operating system): 6 equal admins with no super admin and individual accounts, multi-business structure, a transaction ledger, payment verification synced from TG Housing, automatic receipts, record-attached comments, an immutable-style audit trail, dashboard/reports, and a planning module. The AI assistant comes in Phase 3 and is read-only.

## 1. Architecture: a decoupled, cohesive modular monolith

This is a **modular monolith in one monorepo**, not microservices. Three apps are deployed separately. All shared code lives in packages, and the packages are arranged in strict layers.

### 1a. Dependency rules (enforce these with lint rules, e.g. `eslint-plugin-boundaries` or `dependency-cruiser`, running in CI)

1. **Imports point down only:** `apps/*` → `packages/domain/*` → `packages/platform/*`. Only apps use `packages/ui`. `packages/config` and `packages/testing` are dev tooling that any package may use. A layer never imports from a layer above it.
2. **Apps never import from each other** and never read or write another app's database schema.
3. **Apps talk to each other only through typed events** defined in `packages/platform/contracts`. Events are written with the outbox pattern and delivered by `apps/worker`.
4. **Each domain package has a single public entry point, `src/index.ts`.** Nothing imports its internal files directly, so its internals can change freely.
5. **Domain packages are framework-free:** no React and no Next.js. They are pure TypeScript business rules, tested without a browser.
6. **Domain packages talk to each other only through their public `index.ts`.** If two domains need each other's internals, the boundary is wrong: stop and record it in `docs/DECISIONS.md`.

### 1b. Folder layout

```
techverse/
├── apps/
│   ├── techverse/          # TechVerse Global: public hub + Projects marketplace
│   ├── housing/            # TG Housing: listings, tenant portal, housing admin
│   ├── management/         # TG Management: ledger, verification, reports, planning
│   └── worker/             # job runner: outbox delivery, reminders, receipts, webhooks
├── packages/
│   ├── domain/
│   │   ├── catalog/        # projects/resources, entitlements, downloads
│   │   ├── events/         # event drafts, approval, publication (shared by techverse + housing)
│   │   ├── property/       # properties, units/rooms, media, agents, availability checks, request basket
│   │   ├── tenancy/        # tenants, QR onboarding, tenancies, rent payments, documents
│   │   ├── ledger/         # business entities, transactions, verification, receipts
│   │   └── ops/            # tasks/planning, record-attached comments
│   ├── platform/
│   │   ├── db/             # Prisma schema + client, one schema per app (techverse, housing, management)
│   │   ├── auth/           # identity, sessions, roles per app, 2FA
│   │   ├── payments/       # PaymentProvider interface + adapters (manual, FedaPay, Kkiapay)
│   │   ├── notifications/  # NotificationChannel interface: SMS, web push, in-app, email/WhatsApp links
│   │   ├── storage/        # object storage, signed expiring URLs, upload validation
│   │   ├── audit/          # append-only audit log writer
│   │   ├── outbox/         # write events in the same DB transaction; idempotent delivery
│   │   └── contracts/      # versioned zod schemas for every cross-app event + API types
│   ├── ui/                 # design system built from the chosen MotionSites designs
│   ├── config/             # tsconfig, eslint (incl. boundary rules), Tailwind preset
│   └── testing/            # factories, fixtures, multi-role auth helpers
├── infra/                  # env templates, Vercel + database setup notes
├── docs/                   # spec PDF, ARCHITECTURE.md, DECISIONS.md, CHANGELOG.md
├── turbo.json
└── pnpm-workspace.yaml
```

**Inside an app** (example: `apps/housing`):

```
app/(public)/          listings, property requests, events
app/(tenant)/          tenant dashboard, payments, receipts, documents
app/(admin)/           properties, agents, rooms, tenants, approvals
app/api/webhooks/      payment provider callbacks (verify signature → domain → outbox)
server/                server actions: validate input, check auth, call domain packages
components/            screen pieces composed from packages/ui
public/assets/         MotionSites media saved locally
middleware.ts          session + role guard
```

Apps are **thin shells**: routes, pages, input validation and wiring. Business rules never live in an app.

**Inside a domain package** (example: `packages/domain/tenancy`):

```
src/model.ts           types + status state machines
src/service.ts         use cases (e.g. submitPayment, verifyPayment, linkTenancy)
src/policies.ts        who may do what (called by every use case)
src/repository.ts      data access through platform/db
src/events.ts          publishes contracts events through platform/outbox
src/index.ts           the ONLY public entry point
tests/                 business-rule tests, no browser
```

**Contracts and the worker:**

```
packages/platform/contracts/events/payment-submitted.ts   # versioned schema (v1)
packages/platform/contracts/events/payment-verified.ts
packages/platform/contracts/events/project-purchased.ts
packages/platform/contracts/events/event-approved.ts
packages/platform/contracts/api/                          # request/response types
apps/worker/jobs/deliver-outbox.ts
apps/worker/jobs/rent-reminders.ts
apps/worker/jobs/receipt-pdf.ts
apps/worker/jobs/process-webhook.ts
```

### 1c. How the systems talk (the outbox)

Example: a tenant pays rent.

1. TG Housing saves the payment **and** a `payment.submitted` event in **one database transaction**.
2. `apps/worker` picks up the event, delivers it, retries on failure and skips duplicates (each event has a unique ID and an idempotency key).
3. `ledger` creates the matching TG Management transaction as **Pending Verification**.
4. When an admin verifies it, a `payment.verified` event flows back so TG Housing can generate the receipt and notify the tenant.

TechVerse project sales (`project.purchased`) and event approvals (`event.approved`) use the same path. Nothing is lost if a server crashes partway through, and nothing is recorded twice.

## 2. Tech stack and hosting (propose changes in DECISIONS.md before deviating)

- **Monorepo:** Turborepo + pnpm, with the layout above
- **Framework:** Next.js (App Router) + TypeScript (strict) + Tailwind CSS
- **Hosting:** each app is its **own Vercel project on its own subdomain**, e.g. `techverseglobal.com`, `housing.techverseglobal.com`, `manage.techverseglobal.com`. TG Management can be locked down harder (2FA required, optional IP limits) without affecting the public sites.
- **Motion:** Framer Motion / Motion One plus CSS. Respect `prefers-reduced-motion`.
- **Database:** one managed PostgreSQL (Neon or Supabase) with point-in-time recovery and staging branches. Prisma with **three schemas** (`techverse`, `housing`, `management`) plus the outbox table. Each app writes only to its own schema. Use shared IDs for cross-system references.
- **Auth:** Better Auth or Auth.js. One identity per person with **role memberships per app** (customer, tenant, event creator, housing admin, management admin), a separate session cookie per subdomain, hashed passwords (argon2/bcrypt), rate-limited login, password reset, lockout and a login activity log. **2FA is required for TG Management admins and housing admins.**
- **Files:** Cloudflare R2 (or another S3-compatible store) in a private bucket. Receipts, leases and payment evidence are served only through authorization-aware routes or signed expiring URLs.
- **Property video:** a streaming CDN (Cloudflare Stream or Bunny Stream) for adaptive-bitrate playback on mobile data. Never serve raw MP4s from storage for listings.
- **Job runner:** Inngest or Trigger.dev, hosted from `apps/worker`, for outbox delivery, the SMS reminder schedule, webhook processing and receipt PDFs. Every job has retries and is logged.
- **Payments:** a `PaymentProvider` interface. Candidate Benin/West Africa providers: FedaPay, Kkiapay. Verify them before integrating. Phase 1 = manual Mobile Money with an evidence review workflow.
- **SMS:** a `NotificationChannel` interface behind a provider adapter
- **Audit log:** append-only at the **database level**. The app's database role gets INSERT and SELECT on the audit table but no UPDATE or DELETE.
- **Monitoring:** Sentry (or similar) in all four apps
- **PWA:** manifest, icons, service worker, installable shell and offline/error states for the three user-facing apps
- **Testing:** Vitest (domain + unit), Playwright (E2E + authorization tests with multiple accounts), and the boundary lint rules in CI

## 3. Design direction — use the MotionSites connector

The goal is **state-of-the-art, premium and motion-rich** while staying **mobile-first** (most users are on Android phones over variable networks). It must feel modern and cinematic, but fast.

### 3a. Design discovery (do this first, before any UI code)

1. Call `my_account` to see whether I have a Studio plan, a MotionSites membership, or neither. Tell me what that unlocks.
2. For **each of the three products**, call `find_designs` and pick the 9 designs that best fit that product's personality. Then call `show_designs` so I can choose:
   - **TechVerse Global:** bold tech / innovation hub, energetic and futuristic, ecosystem-of-products feel
   - **TG Housing:** warm, trustworthy, premium real estate, with video and imagery leading
   - **TG Management:** calm, dense, data-first dashboard. Restrained motion: clarity beats spectacle.
3. **Wait for my picks.** Do not choose for me.
4. For each chosen design, call `get_prompt` to get the ready-made HTML and `get_design_md` / `list_design_md` for its design tokens if available. Use `get_related_prompts` if I want alternatives.
5. For hero backgrounds, call `find_backgrounds`, choose 6 per public product and call `show_backgrounds`. After I pick, call `get_background_video`. **Never use a watermarked preview.**
6. Use `build_page_plan` and `list_sections` to plan the extra sections each public page needs (marketplace, listings, events, product showcase, and so on).

### 3b. Turning MotionSites designs into the real product

- MotionSites gives us the **visual layer**: layout, typography, color, motion and hero media. **It does not build the backend, forms, auth or payments.** Those are built here in code, to the spec.
- Convert each chosen design into **reusable React components and Tailwind tokens** in `packages/ui`. Do not paste static HTML pages. Keep one shared TechVerse design language (spacing scale, radii, type scale, motion durations) and give each product its own palette and identity, as the spec requires (section 35).
- **Self-contained assets:** download every image and video the designs use into each app's `public/assets/`, and reference them with local paths. When the work is finished, nothing should load from motionsitescdn.com or motionsites.ai. Fonts and script libraries can stay as they are.
- If I have a Studio plan, `make_image` / `make_video` may be used for hero media and placeholders. Save the results locally the same way. Ask before generating, because each generation costs Studio budget.

### 3c. Performance and accessibility guardrails (non-negotiable)

- Hero videos: compressed MP4/WebM with a poster image, lazy-loaded, muted, `playsinline`, **disabled or swapped for a static image on slow connections / Save-Data / reduced motion**
- Lighthouse mobile targets: Performance ≥ 85, Accessibility ≥ 95, Best Practices ≥ 95
- Large touch targets (≥ 44px), WCAG AA contrast, keyboard navigation, visible focus states
- Clear empty, loading (skeletons) and error states on every screen
- Listings and marketplace results are paginated or use infinite scroll. Never load every video up front.
- Internal dashboards (TG Management, housing admin) use subtle micro-interactions only

## 4. Engineering rules from the spec (non-negotiable)

- **Backend authorization enforces every sensitive operation.** Hiding a button is not security.
- Tenants see only their own data. Event creators have no access to finance or tenant data. Public users see only public resources.
- **Every financial record is traceable.** Verified records are never edited destructively: corrections create adjustment records plus audit entries.
- Screenshots are **evidence attached to a transaction**, never proof of payment by themselves.
- Automated payments are confirmed **only** by a server-side provider webhook or verification, never by the browser success page. Webhooks are idempotent.
- Every important admin action is written to the audit log (who, what, when, before/after). Audit logs can't be edited or deleted from the UI or by the app's database role.
- **Cross-app data moves only through `contracts` events via the outbox.** No direct cross-schema writes and no app-to-app imports.
- Agent notes and private agent details are never exposed publicly.
- Downloads from the Projects marketplace are gated by a server-side entitlement.
- Event submissions and agent-supplied listings don't publish until approved or verified.
- Secrets live in environment variables and are never committed. Use separate dev/staging/prod environments. Use parameterized queries, CSRF protection, secure headers, file type/size validation and safe filenames.
- Reminders and notifications come from server-side scheduled jobs, never client timers. Every notification is logged (recipient, channel, type, time, delivery result, related record).
- Academic integrity: the marketplace is positioned as learning resources, templates, documentation and mentorship. Never "submit this as your own".

## 5. Build order (work feature by feature, stopping at each checkpoint)

Follow the spec's sequence: **requirements → schema → API contracts → auth → core workflows → UI → integrations → tests → security review → deployment.**

**Checkpoint 1: Foundation**

- Monorepo scaffold with the exact folder layout in section 1b (empty domain and platform packages, each with its `src/index.ts`), lint/format/typecheck, env handling, CI
- **Boundary lint rules** enforcing section 1a, with a CI check that fails on any forbidden import
- `docs/DECISIONS.md`, `docs/ARCHITECTURE.md` (include the layer diagram and the outbox flow)
- `platform/outbox` + `platform/contracts` + `apps/worker` skeleton, with one end-to-end test: write an event in a transaction → the worker delivers it once → a duplicate delivery is ignored
- Append-only audit table with database permissions (no UPDATE/DELETE for the app role)
- Full Prisma schema covering every entity in spec section 30, with foreign keys, unique IDs, created_at/updated_at and status enums for every workflow state machine (request basket, payments, transactions, events, tasks)
- Seed script (6 TG Management admins, 5 event creators, sample properties/rooms/tenants/projects)
- → **Stop and show me the schema + ER diagram before continuing.**

**Checkpoint 2: Design system**

- MotionSites discovery (section 3a) → my picks → `packages/ui` tokens + core components (buttons, cards, property card with video, filters, tables, status badges, forms, modals, dashboard widgets, motion primitives)
- A `/design` showcase route in each app
- → **Stop for my visual review.**

**Checkpoint 3: Auth & permissions**

- Roles: public, student/customer, tenant, housing admin, event creator, TG Management admin
- One identity with role memberships per app, a separate session per subdomain, and **2FA required for TG Management and housing admins**
- Authorization checks inside domain `policies.ts` (not only in middleware) + tests that try forbidden access from every role

**Checkpoint 4: TechVerse Global public site + Projects marketplace**

- All public pages, product showcase, events, community link
- Marketplace search and filters (title, department, level, category, price, status) → detail → manual payment submission → reviewer verification → entitlement → secure download → transaction record synced to TG Management

**Checkpoint 5: TG Housing**

- Public listings with search (type, location, price, availability), video-first cards streamed through the video CDN (adaptive bitrate, poster images), verification badges
- Request basket with the full status flow (Submitted → Reviewing → Availability Checking → Options Confirmed / Partially Available / None Available → Customer Contacted → Closed)
- Agent registry and last-checked timestamps (internal only)
- Mini Service Apartment room inventory with instant status updates
- QR code generation + printable PDF per unit → onboarding flow that still requires verification before a tenancy is linked
- Tenant dashboard (profile, unit, next payment, status, history, receipts, documents, notifications)
- Manual payment: submit → Pending Verification → approve/reject → automatic PDF receipt
- Event creator flow: draft → submit → admin approval → publish → subtle temporary homepage highlight

**Checkpoint 6: TG Management**

- Business entities, ledger (all spec section 21 fields and states), configurable categories
- Incoming TG Housing / TechVerse payments arrive as `contracts` events and appear as Pending Verification. Verifying one emits `payment.verified` back to the source app.
- Receipt generation linked to its source transaction
- Comments attached to records, audit-trail viewer
- Dashboard (income, expenses, net, pending, overdue rent, by business/property/category, occupancy, recent activity) + filtered reports + CSV/PDF export
- Planning module (Backlog → Planned → In Progress → Blocked → Review → Completed / Cancelled)

**Checkpoint 7: PWA, hardening & launch readiness**

- Manifests, icons and service workers for all three apps; install tested on Android Chrome
- Each app deployed as its own Vercel project on its own subdomain; worker deployed with the job runner
- Security review pass, point-in-time recovery + a tested restore, error monitoring in all four apps, rollback plan
- Verify every acceptance criterion in spec section 42 and report pass/fail for each

**Phase 2 (only after I sign off on Phase 1):** automated payment provider, SMS reminder schedule (10/5/3 days, due date, overdue), richer reports, digital signatures, notification center.
**Phase 3:** read-only AI assistant for TG Management (cites source records, never invents numbers, never approves or deletes).

## 6. How to work with me

- Begin by restating your understanding of the three systems in 10 bullets or fewer and listing any open questions. Then start Checkpoint 1.
- At each checkpoint: run the tests, typecheck, lint and the boundary check, test on a mobile viewport, commit to Git with a clear message, update `docs/CHANGELOG.md`, and summarize what changed, what's next and any risks.
- Never claim something works without running it. Don't accept a feature just because it looks good in the browser: verify the business logic, edge cases and data integrity.
- Ask before: adding paid services, choosing payment/SMS providers, generating MotionSites media, changing the architecture, or doing anything irreversible to data.
- Anything legal (e-signatures, data protection) or provider-specific must be flagged for validation against Benin requirements before production.

**Start now: read the spec, restate it, list your questions, then call `my_account` and begin MotionSites design discovery for TechVerse Global.**
