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

/** Stable user ids so policies can test ownership ("own" vs "someone else's"). */
export const IDS = {
  customer: "00000000-0000-4000-8000-000000000001",
  otherCustomer: "00000000-0000-4000-8000-000000000002",
  contentAdmin: "00000000-0000-4000-8000-000000000003",
  tenantA: "00000000-0000-4000-8000-000000000004",
  tenantB: "00000000-0000-4000-8000-000000000005",
  creatorA: "00000000-0000-4000-8000-000000000006",
  creatorB: "00000000-0000-4000-8000-000000000007",
  housingAdmin: "00000000-0000-4000-8000-000000000008",
  mgmtAdmin: "00000000-0000-4000-8000-000000000009",
  onboardingUser: "00000000-0000-4000-8000-00000000000a",
} as const;

/**
 * One actor per role the spec defines (CLAUDE.md Checkpoint 3), plus the
 * dangerous variants: admins who haven't passed 2FA, and a second owner.
 */
export const roleActors = {
  public: publicActor,
  customer: userActor(IDS.customer, [["TECHVERSE", "CUSTOMER"]]),
  otherCustomer: userActor(IDS.otherCustomer, [["TECHVERSE", "CUSTOMER"]]),
  contentAdmin: userActor(IDS.contentAdmin, [["TECHVERSE", "CONTENT_ADMIN"]]),
  tenantA: userActor(IDS.tenantA, [["HOUSING", "TENANT"]]),
  tenantB: userActor(IDS.tenantB, [["HOUSING", "TENANT"]]),
  onboardingUser: userActor(IDS.onboardingUser, []),
  creatorA: userActor(IDS.creatorA, [["HOUSING", "EVENT_CREATOR"]]),
  creatorB: userActor(IDS.creatorB, [["HOUSING", "EVENT_CREATOR"]]),
  housingAdmin: userActor(IDS.housingAdmin, [["HOUSING", "HOUSING_ADMIN"]]),
  housingAdminNo2fa: userActor(IDS.housingAdmin, [["HOUSING", "HOUSING_ADMIN"]], {
    twoFactorVerified: false,
  }),
  mgmtAdmin: userActor(IDS.mgmtAdmin, [["MANAGEMENT", "MANAGEMENT_ADMIN"]]),
  mgmtAdminNo2fa: userActor(IDS.mgmtAdmin, [["MANAGEMENT", "MANAGEMENT_ADMIN"]], {
    twoFactorVerified: false,
  }),
  system: { kind: "system", label: "worker" } as Actor,
} satisfies Record<string, Actor>;

export type RoleName = keyof typeof roleActors;

/**
 * Runs `check` for EVERY role and returns the names that were allowed, so a
 * test can assert the exact allow-list: anyone not listed must be refused.
 */
export function allowedRoles(check: (actor: Actor) => boolean): RoleName[] {
  return (Object.keys(roleActors) as RoleName[]).filter((name) => check(roleActors[name]));
}
