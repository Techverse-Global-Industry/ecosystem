# Architecture

TechVerse is **three products in one monorepo**: TechVerse Global, TG Housing and TG Management. They share engineering standards, a design language and a few controlled integration points. It is a **modular monolith**: one repository and one database, with three separately deployed web apps and one worker. It is not a set of microservices.

Source of truth for requirements: [`TechVerse_Global_Three_System_Product_Specification.pdf`](./TechVerse_Global_Three_System_Product_Specification.pdf). Decisions and assumptions: [`DECISIONS.md`](./DECISIONS.md). Data model: [`ER.md`](./ER.md).

## Layers

```mermaid
flowchart TB
  subgraph apps["apps/* — thin shells (routes, pages, input validation, wiring)"]
    TV["techverse<br/>techverseglobal.com"]
    HO["housing<br/>housing.techverseglobal.com"]
    MG["management<br/>manage.techverseglobal.com"]
    WK["worker<br/>outbox · reminders · receipts · webhooks"]
  end
  UI["packages/ui<br/>design system (apps only)"]
  subgraph domain["packages/domain/* — framework-free business rules"]
    CAT[catalog] --- EVT[events] --- PROP[property]
    TEN[tenancy] --- LED[ledger] --- OPS[ops] --- STF[staff]
  end
  subgraph platform["packages/platform/* — infrastructure"]
    DB[db] --- AUTH[auth] --- PAY[payments] --- NOTIF[notifications]
    STO[storage] --- AUD[audit] --- OUT[outbox] --- CON[contracts]
  end
  TOOL["packages/config · packages/testing<br/>dev tooling, usable by any package"]

  apps --> UI
  apps --> domain
  apps --> platform
  domain --> platform
```

### Rules (enforced in CI by `pnpm boundaries`)

| #    | Rule                                                          | dependency-cruiser rule                                            |
| ---- | ------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1    | Imports point down only: apps → domain → platform.            | `domain-must-not-import-apps`, `platform-must-not-import-up`       |
| 1    | Only apps use `packages/ui`.                                  | `only-apps-use-ui`, `ui-must-not-import-domain-or-apps`            |
| 1    | `config` and `testing` are tooling and never import app code. | `tooling-must-not-import-app-code`                                 |
| 2    | Apps never import from each other.                            | `apps-must-not-import-each-other`                                  |
| 4, 6 | A package is imported only through `src/index.ts`.            | `domain-internals-are-private*`, `platform-internals-are-private*` |
| 5    | Domain packages contain no React and no Next.js.              | `domain-is-framework-free` (+ ESLint `no-restricted-imports`)      |
|      | Every import resolves and is a declared dependency.           | `no-unresolvable-imports`, `no-undeclared-dependencies`            |
|      | No circular dependencies.                                     | `no-circular`                                                      |

Workspace imports (`@techverse/*`) are resolved through the pnpm symlinks to their real paths, so they are checked the same way as relative imports. All of these rules were verified by adding forbidden imports and seeing the check fail.

Rule 2's database half ("never read or write another app's schema") is enforced by **Postgres itself**. See [Database](#database).

## Inside an app and a domain package

```
apps/housing/                         packages/domain/tenancy/
  app/(public)/   listings, events      src/model.ts       types + state machines
  app/(tenant)/   tenant portal         src/service.ts     use cases
  app/(admin)/    housing admin         src/policies.ts    who may do what
  app/api/webhooks/                     src/repository.ts  data access via platform/db
  server/         server actions        src/events.ts      outbox publishing
  components/     built from packages/ui src/index.ts      the ONLY public entry
  public/assets/  local media           tests/             no browser
```

Authorization is checked inside the domain use cases (`policies.ts`), not only in the app middleware. Hiding a button is not security.

## How the systems talk: the transactional outbox

Apps never call each other. A cross-app fact is written as a **versioned contract event** (`packages/platform/contracts`) into `platform.OutboxEvent` in the **same database transaction** as the business change. The worker delivers it.

```mermaid
sequenceDiagram
  autonumber
  participant T as Tenant (TG Housing)
  participant H as tenancy domain
  participant DB as Postgres
  participant W as worker
  participant L as ledger domain
  participant A as TG Management admin

  T->>H: submit rent payment + evidence
  H->>DB: BEGIN
  H->>DB: insert housing.RentPayment (Pending Verification)
  H->>DB: insert platform.AuditLog
  H->>DB: insert platform.OutboxEvent payment.submitted v1
  H->>DB: COMMIT (all or nothing)
  W->>DB: claim due events (FOR UPDATE SKIP LOCKED, lease)
  W->>DB: BEGIN
  W->>DB: insert platform.ProcessedEvent (consumer, eventId) — skip if exists
  W->>L: recordIncomingPayment
  L->>DB: insert management.Transaction (Pending Verification) + audit
  W->>DB: mark event DELIVERED
  W->>DB: COMMIT
  A->>L: verify transaction (Checkpoint 6)
  L->>DB: payment.verified v1 → outbox → worker → TG Housing issues receipt
```

Guarantees, each covered by `apps/worker/tests/outbox.e2e.test.ts` against a real Postgres:

- **Nothing is lost.** The event commits with the payment, or neither commits.
- **Nothing is recorded twice.** Each consumer records `(consumer, eventId)` in `platform.ProcessedEvent` in the same transaction as its side effects. A redelivered event is skipped. The unique `Transaction.sourceEventId` and `(sourceSystem, sourceRecordId)` columns back this up.
- **Retries.** A failing consumer rolls back its own partial work. The event goes back to `PENDING` with exponential backoff and is marked `FAILED` after the maximum number of attempts.
- **Concurrency.** Two workers can run at once, because claimed rows are locked with `SKIP LOCKED` and leased.

Current contracts (v1): `payment.submitted`, `payment.verified`, `payment.rejected`, `project.purchased`, `event.approved`, `receipt.issued`, `housing.snapshot`. A breaking change adds a new version next to the old one. Existing versions are never edited.

## Database

One PostgreSQL database with five schemas. See [ER.md](./ER.md) for every table.

| Schema       | Owner                        | Written by                              |
| ------------ | ---------------------------- | --------------------------------------- |
| `identity`   | platform/auth                | all apps (sign-in)                      |
| `platform`   | outbox, audit, notifications | apps enqueue and audit; worker delivers |
| `techverse`  | apps/techverse               | `tv_app_techverse`, worker              |
| `housing`    | apps/housing                 | `tv_app_housing`, worker                |
| `management` | apps/management              | `tv_app_management`, worker             |

Enforced by the database (migration `roles_and_audit`, tested in `packages/platform/audit/tests`):

- **Least-privilege roles.** Each app's role can only touch its own schema, plus identity and the parts of platform it needs. TG Housing cannot even `SELECT` from `management`. Apps can insert outbox events but cannot mark them delivered.
- **Append-only audit log.** App roles get `INSERT` and `SELECT` only. A trigger also rejects `UPDATE`, `DELETE` and `TRUNCATE` for the table owner.
- **Verified money is frozen.** Triggers on `management.Transaction` and `housing.RentPayment` reject changes to the amount, currency, period or parties once a record is `VERIFIED`. The only allowed change is a move to `ADJUSTED` when a correction record supersedes it. Non-draft records cannot be deleted.
- **No cross-schema foreign keys** between app schemas. They reference each other through shared IDs (`sourceRecordId`, `housingPropertyId`). The only cross-schema foreign keys point at `identity.User`.

## Deployment (target)

Each web app is its own Vercel project on its own subdomain. The worker runs the same job functions under the managed job runner. TG Management can be locked down harder (2FA always, optional IP allow-list) without affecting the public sites. See `infra/` and Checkpoint 7.
