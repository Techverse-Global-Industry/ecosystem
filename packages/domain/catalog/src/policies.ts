/**
 * Who may do what in the Projects/Resources marketplace (spec §5).
 * Every use case calls these; hiding a button is not security.
 */
import { actsAs, type Actor } from "@techverse/platform-auth";

export type ProjectVisibility = { status: "DRAFT" | "AVAILABLE" | "UNAVAILABLE" | "ARCHIVED" };
export type OrderOwnership = { customerId: string };
export type EntitlementGrant = { customerId: string; revokedAt: Date | null } | null;

const isContentAdmin = (a: Actor) => actsAs(a, "TECHVERSE", "CONTENT_ADMIN");

/** Public sees available and (marked, not purchasable) unavailable resources; drafts and archived ones only content admins. */
export const canViewProject = (a: Actor, p: ProjectVisibility) =>
  p.status === "AVAILABLE" || p.status === "UNAVAILABLE" || isContentAdmin(a);

/** Create/edit projects, files, departments, categories. */
export const canManageCatalog = (a: Actor) => isContentAdmin(a);

/** Start a purchase and submit manual payment evidence. */
export const canPlaceOrder = (a: Actor) => actsAs(a, "TECHVERSE", "CUSTOMER");

export const canViewOrder = (a: Actor, o: OrderOwnership) =>
  (a.kind === "user" && actsAs(a, "TECHVERSE", "CUSTOMER") && a.userId === o.customerId) ||
  isContentAdmin(a);

/** Downloads need an active, server-side entitlement owned by the caller (spec §5). */
export const canDownload = (a: Actor, e: EntitlementGrant) =>
  e !== null &&
  e.revokedAt === null &&
  a.kind === "user" &&
  actsAs(a, "TECHVERSE", "CUSTOMER") &&
  a.userId === e.customerId;
