"use client";
import type { Messages } from "../i18n/messages.ts";
import { createAuthClient } from "better-auth/react";
import { twoFactorClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [twoFactorClient({ onTwoFactorRedirect: () => window.location.assign("/two-factor") })],
});

/** Better Auth error → a message a person can act on (never leaks whether an email exists). */
export function authMessage(
  error: { status?: number; message?: string; code?: string } | null | undefined,
  t: Messages["auth"],
): string {
  if (!error) return t.generic;
  if (error.code === "ACCOUNT_LOCKED") return t.locked;
  if (error.code === "NO_APP_ACCESS") return t.noAppAccess;
  if (error.status === 429) return t.tooMany;
  if (error.status === 401) return t.wrongPassword;
  return error.message ?? t.generic;
}
