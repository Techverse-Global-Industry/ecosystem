import "server-only";
import { redirect } from "next/navigation";
import { ROLES_REQUIRING_2FA, hasRole, type Actor, type AppRole } from "@techverse/platform-auth";
import { APP, currentActor } from "./auth.ts";

/**
 * Page guard: signed out → sign-in; holds the role but hasn't set up 2FA →
 * security page; lacks the role → no-access page. Domain policies still check
 * every action — this only decides which screen to show.
 */
export async function requirePageRole(
  roles: AppRole[],
  next: string,
): Promise<Extract<Actor, { kind: "user" }>> {
  const actor = await currentActor();
  if (actor.kind !== "user") redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  const held = roles.filter((r) => hasRole(actor, APP, r));
  if (held.length === 0) redirect("/no-access");
  if (held.every((r) => ROLES_REQUIRING_2FA.includes(r)) && !actor.twoFactorVerified)
    redirect("/account/security?required=1");
  return actor;
}

export async function requireSignedIn(next: string): Promise<Extract<Actor, { kind: "user" }>> {
  const actor = await currentActor();
  if (actor.kind !== "user") redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return actor;
}
