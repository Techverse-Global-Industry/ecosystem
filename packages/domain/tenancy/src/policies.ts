/**
 * Tenant portal and tenant administration (spec §12–§15). Tenants see only
 * their own data; event creators never see tenant data.
 */
import { actsAs, ForbiddenError, type Actor } from "@techverse/platform-auth";

export type TenancyOwnership = { tenantUserId: string };

const isAdmin = (a: Actor) => actsAs(a, "HOUSING", "HOUSING_ADMIN");
const isOwnTenant = (a: Actor, t: TenancyOwnership) =>
  a.kind === "user" && actsAs(a, "HOUSING", "TENANT") && a.userId === t.tenantUserId;

/** Tenancy, payments, receipts, documents, notifications. */
export const canViewTenancy = (a: Actor, t: TenancyOwnership) => isOwnTenant(a, t) || isAdmin(a);

export const canSubmitRentPayment = (a: Actor, t: TenancyOwnership) => isOwnTenant(a, t);

/** Begin QR onboarding: any signed-in person (they have no tenant role yet). */
export const canStartOnboarding = (a: Actor) => a.kind === "user";

/** Verify onboarding, link tenancies, generate unit QR codes, upload documents, record payments. */
export const canManageTenants = (a: Actor) => isAdmin(a);

/** A tenant may only submit payments for their own tenancy. */
export function assertCanSubmitRentPayment(
  actor: Actor,
  tenancyOwnerUserId: string,
): asserts actor is Extract<Actor, { kind: "user" }> {
  if (!canSubmitRentPayment(actor, { tenantUserId: tenancyOwnerUserId })) {
    throw new ForbiddenError("You can only submit payments for your own tenancy.");
  }
}
