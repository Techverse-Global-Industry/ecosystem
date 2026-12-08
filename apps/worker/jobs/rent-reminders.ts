/**
 * Job: rent reminder schedule (10/5/3 days before, due date, overdue) — Phase 2.
 * Will run server-side on a schedule and log every notification (spec §16).
 */
export const RENT_REMINDER_OFFSETS_DAYS = [10, 5, 3, 0, -1] as const;
export async function rentReminders(): Promise<never> {
  throw new Error("rent-reminders is a Phase 2 job (SMS provider not chosen yet)");
}
