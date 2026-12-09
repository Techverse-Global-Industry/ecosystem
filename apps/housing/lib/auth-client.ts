"use client";
import { createAuthClient } from "better-auth/react";
import { twoFactorClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [twoFactorClient({ onTwoFactorRedirect: () => window.location.assign("/two-factor") })],
});

/** Better Auth error → a message a person can act on (never leaks whether an email exists). */
export function authMessage(
  error: { status?: number; message?: string; code?: string } | null | undefined,
): string {
  if (!error) return "Something went wrong.";
  if (error.code === "ACCOUNT_LOCKED")
    return "Too many attempts. This account is locked for 15 minutes; you can also reset your password.";
  if (error.code === "NO_APP_ACCESS") return "Your account doesn’t have access to this app.";
  if (error.status === 429) return "Too many attempts. Wait a minute and try again.";
  if (error.status === 401) return "Email or password is incorrect.";
  return error.message ?? "Something went wrong.";
}
