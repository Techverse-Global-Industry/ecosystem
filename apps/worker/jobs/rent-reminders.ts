/**
 * Job: rent reminders (spec §16) — 10/5/3 days before, due date, overdue.
 * Runs server-side on the worker's schedule; idempotent, so running it every
 * hour (or on two workers) never sends a reminder twice. In-app today; SMS is
 * added as a channel when a provider is approved (D-064).
 */
import type { Db } from "@techverse/platform-db";
import { sendDueRentReminders } from "@techverse/domain-tenancy";

export function rentReminders(db: Db, now = new Date()) {
  return sendDueRentReminders(db, now);
}
