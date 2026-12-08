import type { Actor, AppKey, AppRole } from "@techverse/platform-auth";

/** Build a signed-in actor for authorization tests. */
export function userActor(
  userId: string,
  roles: [AppKey, AppRole][],
  opts: { label?: string; twoFactorVerified?: boolean } = {},
): Actor {
  return {
    kind: "user",
    userId,
    label: opts.label ?? `user:${userId.slice(0, 8)}`,
    roles: roles.map(([app, role]) => ({ app, role })),
    twoFactorVerified: opts.twoFactorVerified ?? true,
  };
}

export const publicActor: Actor = { kind: "public" };
