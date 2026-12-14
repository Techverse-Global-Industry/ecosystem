/**
 * Worker runner. Two modes:
 * - always-on (default): polls the outbox every OUTBOX_POLL_MS, for a paid always-on host or local dev.
 * - one pass (`--once` or WORKER_ONCE=1): runs every job once, empties the outbox, then exits.
 *   Used by the scheduled GitHub Actions workflow (.github/workflows/worker.yml, D-076).
 * WORKER_PUBLIC_LOGS=1 keeps error messages (which can quote data) out of the log, for public CI logs.
 */
import { createDb } from "@techverse/platform-db";
import { deliverOutbox } from "./jobs/deliver-outbox.ts";
import { housingSnapshot } from "./jobs/housing-snapshot.ts";
import { rentReminders } from "./jobs/rent-reminders.ts";

const url = process.env.WORKER_DATABASE_URL || process.env.DATABASE_URL;
if (!url) throw new Error("WORKER_DATABASE_URL (or DATABASE_URL) is required");
const db = createDb(url);
const intervalMs = Number(process.env.OUTBOX_POLL_MS ?? 2000);
const once = process.argv.includes("--once") || process.env.WORKER_ONCE === "1";
const publicLogs = process.env.WORKER_PUBLIC_LOGS === "1";

/** One JSON line per event, so the host's log search and alerts can filter on level (spec §42). */
const log = (level: "info" | "error", message: string, extra: Record<string, unknown> = {}) =>
  (level === "error" ? console.error : console.info)(
    JSON.stringify({ level, app: "worker", at: new Date().toISOString(), message, ...extra }),
  );
const errorFields = (e: unknown) =>
  publicLogs
    ? {
        error: e instanceof Error ? e.name : "Error",
        code: (e as { code?: unknown })?.code,
        note: "details hidden in public logs; see the event's lastError in the database",
      }
    : e instanceof Error
      ? { error: e.message, stack: e.stack?.split("\n").slice(0, 8).join("\n") }
      : { error: String(e) };
/** The outbox's own log lines end with the consumer's error message; drop it in public logs. */
const outboxLogger = publicLogs
  ? {
      info: (m: string) => console.info(m),
      warn: (m: string) => console.warn(m.replace(/: [\s\S]*$/, "")),
      error: (m: string) => console.error(m.replace(/: [\s\S]*$/, "")),
    }
  : console;
process.on("unhandledRejection", (e) => log("error", "unhandled rejection", errorFields(e)));

let stopping = false;
process.on("SIGINT", () => (stopping = true));
process.on("SIGTERM", () => (stopping = true));

const SNAPSHOT_EVERY_MS = Number(process.env.HOUSING_SNAPSHOT_MS ?? 15 * 60_000);
let lastSnapshot = 0;
const REMINDERS_EVERY_MS = Number(process.env.RENT_REMINDERS_MS ?? 60 * 60_000);
let lastReminders = 0;
let failures = 0;

async function snapshot() {
  lastSnapshot = Date.now();
  await housingSnapshot(db).catch((e) => {
    failures++;
    log("error", "housing snapshot failed", errorFields(e));
  });
}
async function reminders() {
  lastReminders = Date.now();
  await rentReminders(db)
    .then((r) => r.sent > 0 && log("info", "rent reminders sent", { ...r }))
    .catch((e) => {
      failures++;
      log("error", "rent reminders failed", errorFields(e));
    });
}
/** One outbox pass. A failing pass (e.g. the database is briefly unreachable) is logged and retried. */
async function deliver() {
  try {
    const report = await deliverOutbox(db, { logger: outboxLogger });
    if (report.claimed > 0) log("info", "outbox delivered", { ...report });
    if (report.failed > 0) failures++;
    return report.claimed;
  } catch (e) {
    failures++;
    log("error", "outbox pass failed", errorFields(e));
    return 0;
  }
}

if (once) {
  // Reminders and the snapshot are idempotent, so running them every pass is safe.
  await snapshot();
  await reminders();
  // Empty the outbox, in batches; the cap stops a runaway loop.
  for (let i = 0; i < 40 && !stopping; i++) if ((await deliver()) === 0) break;
  log(failures ? "error" : "info", "worker pass finished", { failures });
  await db.$disconnect();
  process.exit(failures ? 1 : 0);
}

while (!stopping) {
  if (Date.now() - lastSnapshot > SNAPSHOT_EVERY_MS) await snapshot();
  if (Date.now() - lastReminders > REMINDERS_EVERY_MS) await reminders();
  await deliver();
  await new Promise((r) => setTimeout(r, intervalMs));
}
log("info", "worker stopped");
await db.$disconnect();
