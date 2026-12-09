/**
 * Local/dev runner: polls the outbox. In production the same job functions are
 * registered with the managed job runner (Inngest — see docs/DECISIONS.md D-006).
 */
import { createDb } from "@techverse/platform-db";
import { deliverOutbox } from "./jobs/deliver-outbox.ts";
import { housingSnapshot } from "./jobs/housing-snapshot.ts";
import { rentReminders } from "./jobs/rent-reminders.ts";

const url = process.env.WORKER_DATABASE_URL || process.env.DATABASE_URL;
if (!url) throw new Error("WORKER_DATABASE_URL (or DATABASE_URL) is required");
const db = createDb(url);
const intervalMs = Number(process.env.OUTBOX_POLL_MS ?? 2000);

/** One JSON line per event, so the host's log search and alerts can filter on level (spec §42). */
const log = (level: "info" | "error", message: string, extra: Record<string, unknown> = {}) =>
  (level === "error" ? console.error : console.info)(
    JSON.stringify({ level, app: "worker", at: new Date().toISOString(), message, ...extra }),
  );
const errorFields = (e: unknown) =>
  e instanceof Error
    ? { error: e.message, stack: e.stack?.split("\n").slice(0, 8).join("\n") }
    : { error: String(e) };
process.on("unhandledRejection", (e) => log("error", "unhandled rejection", errorFields(e)));

let stopping = false;
process.on("SIGINT", () => (stopping = true));
process.on("SIGTERM", () => (stopping = true));

const SNAPSHOT_EVERY_MS = Number(process.env.HOUSING_SNAPSHOT_MS ?? 15 * 60_000);
let lastSnapshot = 0;
const REMINDERS_EVERY_MS = Number(process.env.RENT_REMINDERS_MS ?? 60 * 60_000);
let lastReminders = 0;

while (!stopping) {
  if (Date.now() - lastSnapshot > SNAPSHOT_EVERY_MS) {
    lastSnapshot = Date.now();
    await housingSnapshot(db).catch((e) => log("error", "housing snapshot failed", errorFields(e)));
  }
  if (Date.now() - lastReminders > REMINDERS_EVERY_MS) {
    lastReminders = Date.now();
    await rentReminders(db)
      .then((r) => r.sent > 0 && log("info", "rent reminders sent", { ...r }))
      .catch((e) => log("error", "rent reminders failed", errorFields(e)));
  }
  // A failing pass (e.g. the database is briefly unreachable) is logged and retried next tick.
  try {
    const report = await deliverOutbox(db);
    if (report.claimed > 0) log("info", "outbox delivered", { ...report });
  } catch (e) {
    log("error", "outbox pass failed", errorFields(e));
  }
  await new Promise((r) => setTimeout(r, intervalMs));
}
log("info", "worker stopped");
await db.$disconnect();
