/**
 * @techverse/platform-auth — identity, per-app sessions, role memberships and 2FA.
 * This file is the ONLY public entry point of the package.
 */
export * from "./actor.ts";
export { createAppAuth, type AppAuth, type AppAuthOptions } from "./server.ts";
export { getActor } from "./session.ts";
export { saveUserLocale, rememberLocaleIfUnset } from "./locale.ts";
export { hashPassword, verifyPassword } from "./password.ts";
export {
  COOKIE_PREFIX,
  SESSION_TTL_SECONDS,
  SESSION_GATE,
  SIGN_UP_ALLOWED,
  LOCKOUT,
  MIN_PASSWORD_LENGTH,
} from "./policy-config.ts";
