/** Who may do what in the tenancy domain. Every use case calls these. */
import { ForbiddenError, hasRole, type Actor } from "@techverse/platform-auth";

/** A tenant may only submit payments for their own tenancy. */
export function assertCanSubmitRentPayment(
  actor: Actor,
  tenancyOwnerUserId: string,
): asserts actor is Extract<Actor, { kind: "user" }> {
  if (
    actor.kind !== "user" ||
    !hasRole(actor, "HOUSING", "TENANT") ||
    actor.userId !== tenancyOwnerUserId
  ) {
    throw new ForbiddenError("You can only submit payments for your own tenancy.");
  }
}
