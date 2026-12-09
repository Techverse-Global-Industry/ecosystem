import type { Db } from "@techverse/platform-db";
import type { Actor, AppKey } from "./actor.ts";
import type { AppAuth } from "./server.ts";

/**
 * Resolve the actor for a request in one app. Anything off — no session, a
 * session minted by another app, a disabled or locked user — is the public actor.
 * Roles come from the database on every request, so revoking a role is immediate.
 */
export async function getActor(
  auth: AppAuth,
  db: Db,
  app: AppKey,
  headers: Headers,
): Promise<Actor> {
  const result = await auth.api.getSession({ headers });
  if (!result) return { kind: "public" };
  const { session, user } = result as {
    session: { app?: string; userId: string };
    user: { id: string; twoFactorEnabled?: boolean | null };
  };
  if (session.app !== app) return { kind: "public" };

  const record = await db.user.findUnique({
    where: { id: user.id },
    select: {
      displayName: true,
      status: true,
      lockedUntil: true,
      twoFactorEnabled: true,
      memberships: { where: { app, revokedAt: null }, select: { app: true, role: true } },
    },
  });
  if (!record || record.status !== "ACTIVE") return { kind: "public" };

  return {
    kind: "user",
    userId: user.id,
    label: record.displayName,
    roles: record.memberships,
    // Better Auth only creates a session after the TOTP step when 2FA is on,
    // so an enabled second factor means this session passed it (D-028).
    twoFactorVerified: record.twoFactorEnabled,
  };
}
