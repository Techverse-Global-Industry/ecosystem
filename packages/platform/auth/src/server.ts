import { betterAuth, type BetterAuthPlugin } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { twoFactor } from "better-auth/plugins/two-factor";
import type { Db, LoginOutcome } from "@techverse/platform-db";
import { ROLES_REQUIRING_2FA, type AppKey } from "./actor.ts";
import { hashPassword, verifyPassword } from "./password.ts";
import {
  passwordResetEmail,
  recipientLocale,
  type Mailer,
} from "@techverse/platform-notifications";
import {
  COOKIE_PREFIX,
  LOCKOUT,
  MIN_PASSWORD_LENGTH,
  SESSION_GATE,
  SESSION_TTL_SECONDS,
  SIGN_UP_ALLOWED,
} from "./policy-config.ts";

export interface AppAuthOptions {
  app: AppKey;
  db: Db;
  /** BETTER_AUTH_SECRET for this app (≥ 32 random bytes). */
  secret: string;
  /** Public origin of this app, e.g. https://housing.techverseglobal.com */
  baseURL: string;
  /** Called with password-reset links. Until an email provider is chosen it is logged (D-029). */
  sendPasswordReset?: (data: { email: string; url: string }) => Promise<void>;
  /** Sends reset emails (D-073). Without one, they're only logged (D-029). */
  mailer?: Mailer | null;
  /** Framework plugins from the app (e.g. nextCookies()). */
  plugins?: BetterAuthPlugin[];
  /** Lifetime of password-reset links (default 30 minutes; staff set-up links use longer). */
  resetTokenTtlSeconds?: number;
  /**
   * Google sign-in (D-067). Only offered where nobody needs 2FA to get in: staff whose
   * role needs 2FA are refused a Google session and must use password + authenticator.
   */
  google?: { clientId: string; clientSecret: string };
  /** Turn off Better Auth's IP rate limiter (tests). Account lockout still applies. */
  disableRateLimit?: boolean;
}

const SIGN_IN = "/sign-in/email";
const APP_NAME: Record<AppKey, string> = {
  TECHVERSE: "TechVerse Global",
  HOUSING: "TG Housing",
  MANAGEMENT: "TG Management",
};
const VERIFY_TOTP = "/two-factor/verify-totp";
const VERIFY_BACKUP = "/two-factor/verify-backup-code";
/** Paths that end a social (OAuth) sign-in by creating a session. */
const isSocialPath = (path: string | undefined) =>
  Boolean(path && (path.startsWith("/callback/") || path === "/sign-in/social"));

/**
 * One Better Auth instance per app. All apps share the identity tables, but each
 * app has its own cookie prefix (and host), and every session row is stamped
 * with the app that created it, so a session never works in another app.
 */
export function createAppAuth(opts: AppAuthOptions) {
  const { app, db } = opts;

  const record = async (
    outcome: LoginOutcome,
    identifier: string,
    userId: string | null,
    headers?: Headers | null,
  ) => {
    await db.loginActivity.create({
      data: {
        app,
        outcome,
        identifier: identifier.toLowerCase().slice(0, 320),
        userId,
        ipAddress: headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        userAgent: headers?.get("user-agent")?.slice(0, 500) ?? null,
      },
    });
  };

  /** Admin roles skip TOTP on a social sign-in, so those people may only use password + 2FA. */
  const needsSecondFactor = async (userId: string) =>
    (await db.roleMembership.count({
      where: { userId, app, revokedAt: null, role: { in: [...ROLES_REQUIRING_2FA] } },
    })) > 0;

  const hasGateRole = async (userId: string) => {
    const roles = SESSION_GATE[app];
    if (!roles) return true;
    const n = await db.roleMembership.count({
      where: { userId, app, revokedAt: null, role: { in: [...roles] } },
    });
    return n > 0;
  };

  return betterAuth({
    appName: "TechVerse",
    secret: opts.secret,
    baseURL: opts.baseURL,
    database: prismaAdapter(db, { provider: "postgresql" }),
    telemetry: { enabled: false },
    advanced: {
      cookiePrefix: COOKIE_PREFIX[app],
      database: { generateId: "uuid" },
    },
    user: {
      fields: { name: "displayName" },
    },
    session: {
      expiresIn: SESSION_TTL_SECONDS[app],
      updateAge: Math.min(SESSION_TTL_SECONDS[app] / 4, 60 * 60 * 24),
      additionalFields: { app: { type: "string", required: true, input: false } },
    },
    ...(opts.google && {
      socialProviders: {
        google: {
          clientId: opts.google.clientId,
          clientSecret: opts.google.clientSecret,
          prompt: "select_account" as const,
          disableImplicitSignUp: !SIGN_UP_ALLOWED[app],
        },
      },
    }),
    account: {
      // A Google account with the same (Google-verified) email joins the existing identity.
      accountLinking: { enabled: true, trustedProviders: ["google"] },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: !SIGN_UP_ALLOWED[app],
      minPasswordLength: MIN_PASSWORD_LENGTH,
      maxPasswordLength: 128,
      autoSignIn: true,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: opts.resetTokenTtlSeconds ?? 60 * 30,
      password: { hash: hashPassword, verify: verifyPassword },
      sendResetPassword: async ({ user, url }) => {
        if (opts.sendPasswordReset) return opts.sendPasswordReset({ email: user.email, url });
        // Every notification is logged (spec §16); the link itself never is.
        const log = await db.notification.create({
          data: {
            app,
            recipientUserId: user.id,
            recipientAddress: user.email,
            channel: "EMAIL",
            type: "auth.password-reset",
            body: "Password reset requested",
            relatedType: "User",
            relatedId: user.id,
            status: "SCHEDULED",
          },
        });
        if (!opts.mailer) return;
        const minutes = Math.round((opts.resetTokenTtlSeconds ?? 60 * 30) / 60);
        const msg = passwordResetEmail(await recipientLocale(db, user.id), {
          appName: APP_NAME[app],
          url,
          minutes,
        });
        try {
          const sent = await opts.mailer.send({ to: user.email, ...msg });
          await db.notification.update({
            where: { id: log.id },
            data: {
              status: "SENT",
              sentAt: new Date(),
              deliveryResult: `sent ${sent.messageId}`.slice(0, 200),
            },
          });
        } catch (e) {
          // Same answer to the visitor either way (never reveals whether the email exists).
          await db.notification.update({
            where: { id: log.id },
            data: {
              status: "FAILED",
              deliveryResult: String((e as Error).message ?? e).slice(0, 200),
            },
          });
        }
      },
    },
    rateLimit: {
      enabled: !opts.disableRateLimit,
      // Counters live in Postgres so every server instance shares them (D-031).
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        [SIGN_IN]: { window: 60, max: 10 },
        [VERIFY_TOTP]: { window: 60, max: 10 },
        "/sign-up/email": { window: 60 * 10, max: 5 },
        "/request-password-reset": { window: 60 * 10, max: 3 },
      },
    },
    plugins: [twoFactor({ issuer: "TechVerse" }), ...(opts.plugins ?? [])],
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            // Self-registration on TechVerse Global makes you a customer (student).
            if (app === "TECHVERSE") {
              await db.roleMembership.create({
                data: { userId: user.id, app: "TECHVERSE", role: "CUSTOMER" },
              });
            }
          },
        },
      },
      session: {
        create: {
          before: async (session, ctx) => {
            if (!(await hasGateRole(session.userId))) return false;
            if (isSocialPath(ctx?.path) && (await needsSecondFactor(session.userId))) {
              const u = await db.user.findUnique({ where: { id: session.userId } });
              await record("NO_ACCESS", u?.email ?? "(google)", session.userId, ctx?.headers);
              return false;
            }
            return { data: { ...session, app } };
          },
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== SIGN_IN) return;
        const email = String(
          (ctx.body as { email?: string } | undefined)?.email ?? "",
        ).toLowerCase();
        const user = await db.user.findUnique({ where: { email } });
        if (!user) return;
        if (user.status !== "ACTIVE" || (user.lockedUntil && user.lockedUntil > new Date())) {
          await record("LOCKED_OUT", email, user.id, ctx.headers);
          throw new APIError("FORBIDDEN", {
            message: "This account is temporarily locked. Try again later or reset your password.",
            code: "ACCOUNT_LOCKED",
          });
        }
        // Valid credentials but no access to this app: refuse before a session exists.
        if (!(await hasGateRole(user.id))) {
          const ok = await db.account.findFirst({
            where: { userId: user.id, providerId: "credential" },
          });
          const password = String((ctx.body as { password?: string } | undefined)?.password ?? "");
          if (ok?.password && (await verifyPassword({ hash: ok.password, password }))) {
            await record("NO_ACCESS", email, user.id, ctx.headers);
            throw new APIError("FORBIDDEN", {
              message: "Your account doesn’t have access to this app.",
              code: "NO_APP_ACCESS",
            });
          }
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        const returned = ctx.context.returned;
        const failed = isAPIError(returned);

        if (ctx.path === SIGN_IN) {
          const email = String(
            (ctx.body as { email?: string } | undefined)?.email ?? "",
          ).toLowerCase();
          const user = email ? await db.user.findUnique({ where: { email } }) : null;
          if (failed) {
            if (
              (returned as APIError).body?.code === "ACCOUNT_LOCKED" ||
              (returned as APIError).body?.code === "NO_APP_ACCESS"
            )
              return;
            if (user) {
              const failures = user.failedLogins + 1;
              await db.user.update({
                where: { id: user.id },
                data: {
                  failedLogins: failures,
                  lockedUntil:
                    failures >= LOCKOUT.maxFailures
                      ? new Date(Date.now() + LOCKOUT.minutes * 60_000)
                      : user.lockedUntil,
                },
              });
            }
            await record("BAD_CREDENTIALS", email || "(none)", user?.id ?? null, ctx.headers);
            return;
          }
          if (user)
            await db.user.update({
              where: { id: user.id },
              data: { failedLogins: 0, lockedUntil: null },
            });
          // With 2FA on, the password step succeeds but no session exists until the TOTP step.
          const needs2fa =
            Boolean(user?.twoFactorEnabled) ||
            Boolean((returned as { twoFactorRedirect?: boolean } | null)?.twoFactorRedirect);
          await record(
            needs2fa ? "TWO_FACTOR_REQUIRED" : "SUCCESS",
            email,
            user?.id ?? null,
            ctx.headers,
          );
          return;
        }

        if (isSocialPath(ctx.path)) {
          const session = ctx.context.newSession;
          if (session) await record("SUCCESS", session.user.email, session.user.id, ctx.headers);
          return;
        }

        if (ctx.path === VERIFY_TOTP || ctx.path === VERIFY_BACKUP) {
          const session = ctx.context.newSession;
          if (failed) await record("TWO_FACTOR_FAILED", "(2fa)", null, ctx.headers);
          else if (session)
            await record("SUCCESS", session.user.email, session.user.id, ctx.headers);
        }
      }),
    },
  });
}

export type AppAuth = ReturnType<typeof createAppAuth>;
