/**
 * TG Management ledger (spec §18–§23, §31): the six equal admins, after 2FA,
 * and nobody else. No super admin: every admin has the same rights.
 */
import { actsAs, type Actor } from "@techverse/platform-auth";

const isAdmin = (a: Actor) => actsAs(a, "MANAGEMENT", "MANAGEMENT_ADMIN");

export const canViewLedger = (a: Actor) => isAdmin(a);
/** Record income/expenses, attach evidence. */
export const canRecordTransaction = (a: Actor) => isAdmin(a);
/** Verify or reject a pending transaction (with a reason). */
export const canVerifyTransaction = (a: Actor) => isAdmin(a);
/**
 * Two-person rule (D-056): nobody decides on a record they submitted themselves,
 * so every verified transaction has passed a second pair of eyes.
 */
export const isOwnSubmission = (a: Actor, t: { submittedById: string | null }) =>
  a.kind === "user" && t.submittedById !== null && t.submittedById === a.userId;
/** Corrections are new adjustment records; verified rows are never edited. */
export const canAdjustTransaction = (a: Actor) => isAdmin(a);
export const canManageBusinessSetup = (a: Actor) => isAdmin(a);
export const canViewAuditTrail = (a: Actor) => isAdmin(a);
export const canExportReports = (a: Actor) => isAdmin(a);
