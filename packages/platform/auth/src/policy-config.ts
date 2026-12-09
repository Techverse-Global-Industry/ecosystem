import type { AppKey, AppRole } from "./actor.ts";

export const COOKIE_PREFIX: Record<AppKey, string> = {
  TECHVERSE: "tv",
  HOUSING: "tgh",
  MANAGEMENT: "tgm",
};

/** Session lifetime per app: the internal operating system gets short sessions. */
export const SESSION_TTL_SECONDS: Record<AppKey, number> = {
  TECHVERSE: 60 * 60 * 24 * 14,
  HOUSING: 60 * 60 * 24 * 7,
  MANAGEMENT: 60 * 60 * 8,
};

/** Who may open a session in each app at all (null = anyone with an account). */
export const SESSION_GATE: Record<AppKey, readonly AppRole[] | null> = {
  TECHVERSE: null, // customers, content admins; new sign-ups become customers
  HOUSING: null, // tenants mid-onboarding have no role yet; pages enforce roles
  MANAGEMENT: ["MANAGEMENT_ADMIN"],
};

/** Who may self-register in each app. */
export const SIGN_UP_ALLOWED: Record<AppKey, boolean> = {
  TECHVERSE: true,
  HOUSING: true,
  MANAGEMENT: false,
};

export const LOCKOUT = { maxFailures: 5, minutes: 15 } as const;
export const MIN_PASSWORD_LENGTH = 10;
