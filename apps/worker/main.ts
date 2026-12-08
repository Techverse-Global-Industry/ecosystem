/**
 * Local/dev runner: polls the outbox. In production the same job functions are
 * registered with the managed job runner (Inngest — see docs/DECISIONS.md D-006).
 */
import { createDb } from "@techverse/platform-db";
import { deliverOutbox } from "./jobs/deliver-outbox.ts";

const url = process.env.WORKER_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) throw new Error("WORKER_DATABASE_URL (or DATABASE_URL) is required");
const db = createDb(url);
const intervalMs = Number(process.env.OUTBOX_POLL_MS ?? 2000);

let stopping = false;
process.on("SIGINT", () => (stopping = true));
process.on("SIGTERM", () => (stopping = true));

while (!stopping) {
  const report = await deliverOutbox(db);
  if (report.claimed > 0) console.info("[worker] outbox", report);
  await new Promise((r) => setTimeout(r, intervalMs));
}
await db.$disconnect();
