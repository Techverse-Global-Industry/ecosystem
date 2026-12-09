/** Who is performing an action. Built from the session by each app (Checkpoint 3). */
export type AppKey = "TECHVERSE" | "HOUSING" | "MANAGEMENT";
export type AppRole =
  "CUSTOMER" | "CONTENT_ADMIN" | "TENANT" | "EVENT_CREATOR" | "HOUSING_ADMIN" | "MANAGEMENT_ADMIN";

export interface RoleGrant {
  app: AppKey;
  role: AppRole;
}

export type Actor =
  | { kind: "user"; userId: string; label: string; roles: RoleGrant[]; twoFactorVerified: boolean }
  | { kind: "system"; label: string }
  | { kind: "public" };

export const systemActor = (label: string): Actor => ({ kind: "system", label });

export function hasRole(actor: Actor, app: AppKey, role: AppRole): boolean {
  return actor.kind === "user" && actor.roles.some((r) => r.app === app && r.role === role);
}

/** Roles that must have completed 2FA in the current session. */
export const ROLES_REQUIRING_2FA: readonly AppRole[] = ["HOUSING_ADMIN", "MANAGEMENT_ADMIN"];

export class ForbiddenError extends Error {
  readonly code = "FORBIDDEN";
  constructor(message = "You are not allowed to do this.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/**
 * True when the actor may act in this role right now: they hold it AND, for
 * admin roles, this session passed two-factor authentication.
 */
export function actsAs(actor: Actor, app: AppKey, role: AppRole): boolean {
  if (!hasRole(actor, app, role)) return false;
  return !ROLES_REQUIRING_2FA.includes(role) || (actor.kind === "user" && actor.twoFactorVerified);
}

export const isSignedIn = (actor: Actor): actor is Extract<Actor, { kind: "user" }> =>
  actor.kind === "user";

/** Throw `ForbiddenError` unless `allowed`. Use with the `can*` policy functions. */
export function ensure(allowed: boolean, message?: string): asserts allowed {
  if (!allowed) throw new ForbiddenError(message);
}

/** Throws unless the actor holds the role (and has passed 2FA when the role requires it). */
export function requireRole(
  actor: Actor,
  app: AppKey,
  role: AppRole,
): asserts actor is Extract<Actor, { kind: "user" }> {
  if (!hasRole(actor, app, role)) throw new ForbiddenError();
  if (ROLES_REQUIRING_2FA.includes(role) && actor.kind === "user" && !actor.twoFactorVerified) {
    throw new ForbiddenError("Two-factor authentication is required for this action.");
  }
}

export function actorUserId(actor: Actor): string | null {
  return actor.kind === "user" ? actor.userId : null;
}

export function actorLabel(actor: Actor): string {
  return actor.kind === "public" ? "public" : actor.label;
}
