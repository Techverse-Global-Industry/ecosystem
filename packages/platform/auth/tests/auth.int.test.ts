/**
 * Better Auth wired to our identity schema, against a real PostgreSQL:
 * sign-up rules per app, per-app sessions, the membership gate, lockout,
 * the login activity log, argon2id storage and the 2FA flow.
 */
import { createHmac, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type Db } from "@techverse/platform-db";
import { testDatabaseUrl } from "@techverse/testing";
import {
  createAppAuth,
  getActor,
  hashPassword,
  requireRole,
  type AppAuth,
  type AppKey,
} from "../src/index.ts";

let db: Db;
const auth = {} as Record<AppKey, AppAuth>;
const ORIGIN: Record<AppKey, string> = {
  TECHVERSE: "http://localhost:3000",
  HOUSING: "http://localhost:3001",
  MANAGEMENT: "http://localhost:3002",
};
const PASSWORD = "correct-horse-battery";

beforeAll(async () => {
  db = createDb(testDatabaseUrl());
  for (const app of ["TECHVERSE", "HOUSING", "MANAGEMENT"] as const) {
    auth[app] = createAppAuth({
      app,
      db,
      secret: "test-secret-".padEnd(48, "x"),
      baseURL: ORIGIN[app],
      disableRateLimit: true,
    });
  }
});
afterAll(() => db.$disconnect());

const uniqueEmail = () => `${randomUUID()}@example.test`;

/** Create a user with a credential and the given memberships, like the seed does. */
async function makeUser(
  roles: [
    AppKey,
    (
      | "CUSTOMER"
      | "TENANT"
      | "EVENT_CREATOR"
      | "HOUSING_ADMIN"
      | "MANAGEMENT_ADMIN"
      | "CONTENT_ADMIN"
    ),
  ][],
) {
  const email = uniqueEmail();
  const user = await db.user.create({
    data: {
      email,
      displayName: "Test Person",
      emailVerified: true,
      memberships: { create: roles.map(([app, role]) => ({ app, role })) },
    },
  });
  await db.account.create({
    data: {
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: await hashPassword(PASSWORD),
    },
  });
  return { user, email };
}

const headersFor = (app: AppKey, cookie?: string) => {
  const h = new Headers({
    origin: ORIGIN[app],
    "content-type": "application/json",
    "user-agent": "vitest",
  });
  if (cookie) h.set("cookie", cookie);
  return h;
};

/** Collect Set-Cookie headers into a Cookie header value. */
const cookiesOf = (res: Response) =>
  res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .filter((c) => !c!.endsWith("="))
    .join("; ");

/** Sign in; refusals thrown by our hooks are turned into a Response like the HTTP handler does. */
async function signIn(app: AppKey, email: string, password = PASSWORD): Promise<Response> {
  try {
    return await auth[app].api.signInEmail({
      body: { email, password },
      headers: headersFor(app),
      asResponse: true,
    });
  } catch (e) {
    const err = e as { statusCode?: number; body?: unknown };
    if (!err.statusCode) throw e;
    return new Response(JSON.stringify(err.body ?? {}), { status: err.statusCode });
  }
}

/** RFC 6238 TOTP (SHA-1, 30 s, 6 digits) from an otpauth:// URI. */
function totpFromUri(uri: string, at = Date.now()) {
  const secret = new URL(uri).searchParams.get("secret")!;
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const ch of secret.replace(/=+$/, "").toUpperCase())
    bits += alphabet.indexOf(ch).toString(2).padStart(5, "0");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 1000 / 30)));
  const h = createHmac("sha1", key).update(counter).digest();
  const o = h[h.length - 1]! & 0xf;
  const code = ((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).toString().padStart(6, "0");
  return code;
}

describe("sign-up", () => {
  it("TechVerse sign-up creates a customer with an argon2id password and a TechVerse session", async () => {
    const email = uniqueEmail();
    const res = await auth.TECHVERSE.api.signUpEmail({
      body: { email, password: PASSWORD, name: "New Student" },
      headers: headersFor("TECHVERSE"),
      asResponse: true,
    });
    expect(res.status).toBe(200);
    const user = await db.user.findUniqueOrThrow({
      where: { email },
      include: { memberships: true, accounts: true, sessions: true },
    });
    expect(user.displayName).toBe("New Student");
    expect(user.memberships.map((m) => [m.app, m.role])).toEqual([["TECHVERSE", "CUSTOMER"]]);
    expect(user.accounts[0]!.password).toMatch(/^\$argon2id\$/);
    expect(user.sessions.map((s) => s.app)).toEqual(["TECHVERSE"]);

    const actor = await getActor(
      auth.TECHVERSE,
      db,
      "TECHVERSE",
      headersFor("TECHVERSE", cookiesOf(res)),
    );
    expect(actor).toMatchObject({ kind: "user", roles: [{ app: "TECHVERSE", role: "CUSTOMER" }] });
  });

  it("TG Management does not allow self-registration", async () => {
    await expect(
      auth.MANAGEMENT.api.signUpEmail({
        body: { email: uniqueEmail(), password: PASSWORD, name: "Intruder" },
        headers: headersFor("MANAGEMENT"),
      }),
    ).rejects.toThrow();
  });

  it("rejects short passwords", async () => {
    await expect(
      auth.TECHVERSE.api.signUpEmail({
        body: { email: uniqueEmail(), password: "short", name: "X" },
        headers: headersFor("TECHVERSE"),
      }),
    ).rejects.toThrow();
  });
});

describe("per-app access", () => {
  it("a tenant with the right password cannot open a TG Management session", async () => {
    const { user, email } = await makeUser([["HOUSING", "TENANT"]]);
    const res = await signIn("MANAGEMENT", email);
    expect(res.status).toBe(403);
    expect(await db.session.count({ where: { userId: user.id } })).toBe(0);
    const log = await db.loginActivity.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });
    expect(log?.outcome).toBe("NO_ACCESS");
  });

  it("a session from one app is worthless in another", async () => {
    const { email } = await makeUser([
      ["TECHVERSE", "CUSTOMER"],
      ["HOUSING", "TENANT"],
    ]);
    const res = await signIn("TECHVERSE", email);
    const tvCookie = cookiesOf(res);
    // Same token presented to TG Housing under its cookie name.
    const asHousing = tvCookie.replace(/(^|; )tv\./g, "$1tgh.");
    const actor = await getActor(auth.HOUSING, db, "HOUSING", headersFor("HOUSING", asHousing));
    expect(actor.kind).toBe("public");
  });

  it("revoking a membership takes effect on the next request", async () => {
    const { user, email } = await makeUser([["TECHVERSE", "CONTENT_ADMIN"]]);
    const cookie = cookiesOf(await signIn("TECHVERSE", email));
    expect(
      (await getActor(auth.TECHVERSE, db, "TECHVERSE", headersFor("TECHVERSE", cookie))).kind,
    ).toBe("user");
    await db.roleMembership.updateMany({
      where: { userId: user.id },
      data: { revokedAt: new Date() },
    });
    const actor = await getActor(auth.TECHVERSE, db, "TECHVERSE", headersFor("TECHVERSE", cookie));
    expect(actor.kind === "user" && actor.roles).toEqual([]);
  });

  it("a disabled account is treated as public even with a live session", async () => {
    const { user, email } = await makeUser([["HOUSING", "TENANT"]]);
    const cookie = cookiesOf(await signIn("HOUSING", email));
    await db.user.update({ where: { id: user.id }, data: { status: "DISABLED" } });
    expect((await getActor(auth.HOUSING, db, "HOUSING", headersFor("HOUSING", cookie))).kind).toBe(
      "public",
    );
  });
});

describe("lockout and login activity", () => {
  it(`locks the account after 5 failures, even for the right password, and logs every attempt`, async () => {
    const { user, email } = await makeUser([["HOUSING", "TENANT"]]);
    for (let i = 0; i < 5; i++)
      expect((await signIn("HOUSING", email, "wrong-password-123")).status).toBe(401);
    const locked = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(locked.failedLogins).toBe(5);
    expect(locked.lockedUntil!.getTime()).toBeGreaterThan(Date.now());

    const res = await signIn("HOUSING", email);
    expect(res.status).toBe(403);
    const outcomes = (
      await db.loginActivity.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } })
    ).map((l) => l.outcome);
    expect(outcomes).toEqual([
      "BAD_CREDENTIALS",
      "BAD_CREDENTIALS",
      "BAD_CREDENTIALS",
      "BAD_CREDENTIALS",
      "BAD_CREDENTIALS",
      "LOCKED_OUT",
    ]);
  });

  it("a successful sign-in resets the failure counter", async () => {
    const { user, email } = await makeUser([["HOUSING", "TENANT"]]);
    await signIn("HOUSING", email, "wrong-password-123");
    expect((await signIn("HOUSING", email)).status).toBe(200);
    expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).failedLogins).toBe(0);
  });

  it("logs failed attempts for unknown emails without revealing anything", async () => {
    const email = uniqueEmail();
    expect((await signIn("TECHVERSE", email)).status).toBe(401);
    expect(
      await db.loginActivity.count({ where: { identifier: email, outcome: "BAD_CREDENTIALS" } }),
    ).toBe(1);
  });
});

describe("two-factor authentication for admins", () => {
  it("an admin without 2FA can sign in but every admin action is refused until 2FA is on", async () => {
    const { email } = await makeUser([["MANAGEMENT", "MANAGEMENT_ADMIN"]]);
    const cookie = cookiesOf(await signIn("MANAGEMENT", email));
    const actor = await getActor(
      auth.MANAGEMENT,
      db,
      "MANAGEMENT",
      headersFor("MANAGEMENT", cookie),
    );
    expect(actor).toMatchObject({ kind: "user", twoFactorVerified: false });
    expect(() => requireRole(actor, "MANAGEMENT", "MANAGEMENT_ADMIN")).toThrow(/Two-factor/);
  });

  it("enrol → verify → later sign-ins need the TOTP code before a session exists", async () => {
    const { user, email } = await makeUser([["MANAGEMENT", "MANAGEMENT_ADMIN"]]);
    const cookie = cookiesOf(await signIn("MANAGEMENT", email));

    const enabled = (await auth.MANAGEMENT.api.enableTwoFactor({
      body: { password: PASSWORD },
      headers: headersFor("MANAGEMENT", cookie),
    })) as { totpURI: string; backupCodes: string[] };
    expect(enabled.totpURI).toMatch(/^otpauth:\/\/totp\//);
    expect(enabled.backupCodes.length).toBeGreaterThan(0);
    await auth.MANAGEMENT.api.verifyTOTP({
      body: { code: totpFromUri(enabled.totpURI) },
      headers: headersFor("MANAGEMENT", cookie),
    });
    expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).twoFactorEnabled).toBe(
      true,
    );
    const secretRow = await db.twoFactor.findFirstOrThrow({ where: { userId: user.id } });
    expect(enabled.totpURI).not.toContain(secretRow.secret); // stored encrypted, not as the raw secret

    // Fresh sign-in: password alone is not enough.
    await db.session.deleteMany({ where: { userId: user.id } });
    const step1 = await signIn("MANAGEMENT", email);
    expect(await step1.json()).toMatchObject({ twoFactorRedirect: true });
    expect(await db.session.count({ where: { userId: user.id } })).toBe(0);

    // Wrong code is refused and logged.
    const pending = cookiesOf(step1);
    await expect(
      auth.MANAGEMENT.api.verifyTOTP({
        body: { code: "000000" },
        headers: headersFor("MANAGEMENT", pending),
      }),
    ).rejects.toThrow();
    expect(
      await db.loginActivity.count({ where: { outcome: "TWO_FACTOR_FAILED" } }),
    ).toBeGreaterThan(0);

    // Right code creates a MANAGEMENT session; the actor may now act as admin.
    const step2 = await auth.MANAGEMENT.api.verifyTOTP({
      body: { code: totpFromUri(enabled.totpURI) },
      headers: headersFor("MANAGEMENT", pending),
      asResponse: true,
    });
    expect(step2.status).toBe(200);
    const actor = await getActor(
      auth.MANAGEMENT,
      db,
      "MANAGEMENT",
      headersFor("MANAGEMENT", cookiesOf(step2)),
    );
    expect(actor).toMatchObject({ kind: "user", twoFactorVerified: true });
    expect(() => requireRole(actor, "MANAGEMENT", "MANAGEMENT_ADMIN")).not.toThrow();
    const outcomes = (
      await db.loginActivity.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } })
    ).map((l) => l.outcome);
    expect(outcomes).toContain("TWO_FACTOR_REQUIRED");
    expect(outcomes.at(-1)).toBe("SUCCESS");
  });
});

describe("shared rate limiting (D-031)", () => {
  it("sign-in attempts from one IP are counted across server instances", async () => {
    // Two instances = two serverless functions; both read and write the same Postgres counters.
    const instance = () =>
      createAppAuth({
        app: "TECHVERSE",
        db,
        secret: "test-secret-".padEnd(48, "x"),
        baseURL: ORIGIN.TECHVERSE,
      });
    const servers = [instance(), instance()];
    const octet = () => Math.floor(Math.random() * 250) + 1;
    const ip = `10.${octet()}.${octet()}.${octet()}`;
    const attempt = (n: number) =>
      servers[n % 2]!.handler(
        new Request(`${ORIGIN.TECHVERSE}/api/auth/sign-in/email`, {
          method: "POST",
          headers: {
            origin: ORIGIN.TECHVERSE,
            "content-type": "application/json",
            "x-forwarded-for": ip,
          },
          body: JSON.stringify({ email: uniqueEmail(), password: "not-the-password" }),
        }),
      );
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await attempt(i)).status);
    expect(statuses.slice(0, 10)).not.toContain(429); // 10 per minute per IP (spread over both)
    expect(statuses.slice(10)).toEqual([429, 429]);
    expect(await db.rateLimit.count({ where: { key: { contains: ip } } })).toBe(1);
  });
});

describe("Google sign-in (D-067)", () => {
  const googleAuth = (app: AppKey) =>
    createAppAuth({
      app,
      db,
      secret: "test-secret-".padEnd(48, "x"),
      baseURL: ORIGIN[app],
      disableRateLimit: true,
      google: { clientId: "test-client", clientSecret: "test-secret" },
    });
  const sessionHook = (a: AppAuth) =>
    (
      a.options.databaseHooks!.session!.create!.before as (
        s: { userId: string },
        ctx: { path: string; headers?: Headers } | null,
      ) => Promise<unknown>
    ).bind(null);

  it("is offered only when configured, and links to an existing account by email", () => {
    const a = googleAuth("HOUSING");
    expect(a.options.socialProviders?.google?.clientId).toBe("test-client");
    expect(a.options.account?.accountLinking?.trustedProviders).toEqual(["google"]);
    expect(auth.HOUSING.options.socialProviders).toBeUndefined();
  });

  it("never gives a Google session to someone whose role needs 2FA", async () => {
    const a = googleAuth("HOUSING");
    const hook = sessionHook(a);
    const admin = await db.user.create({
      data: {
        email: `g-admin-${randomUUID()}@example.test`,
        displayName: "G Admin",
        twoFactorEnabled: true,
      },
    });
    await db.roleMembership.create({
      data: { userId: admin.id, app: "HOUSING", role: "HOUSING_ADMIN" },
    });
    const tenant = await db.user.create({
      data: { email: `g-tenant-${randomUUID()}@example.test`, displayName: "G Tenant" },
    });
    await db.roleMembership.create({ data: { userId: tenant.id, app: "HOUSING", role: "TENANT" } });

    expect(await hook({ userId: admin.id }, { path: "/callback/google" })).toBe(false);
    expect(await hook({ userId: admin.id }, { path: "/sign-in/social" })).toBe(false);
    expect(
      await db.loginActivity.count({
        where: { userId: admin.id, outcome: "NO_ACCESS", app: "HOUSING" },
      }),
    ).toBe(2);
    // The same admin still gets a session through the password + TOTP path.
    expect(await hook({ userId: admin.id }, { path: "/two-factor/verify-totp" })).toMatchObject({
      data: { app: "HOUSING" },
    });
    // Tenants and customers can use Google.
    expect(await hook({ userId: tenant.id }, { path: "/callback/google" })).toMatchObject({
      data: { app: "HOUSING" },
    });
  });
});

describe("language preference (D-068)", () => {
  it("is saved on the account, and set at sign-in only when unset", async () => {
    const { saveUserLocale, rememberLocaleIfUnset } = await import("../src/index.ts");
    const u = await db.user.create({
      data: { email: `lang-${randomUUID()}@example.test`, displayName: "Lang" },
    });
    await rememberLocaleIfUnset(db, u.id, "en");
    expect((await db.user.findUniqueOrThrow({ where: { id: u.id } })).locale).toBe("en");
    await rememberLocaleIfUnset(db, u.id, "fr"); // already chosen: unchanged
    expect((await db.user.findUniqueOrThrow({ where: { id: u.id } })).locale).toBe("en");
    await saveUserLocale(db, u.id, "fr"); // the toggle always wins
    expect((await db.user.findUniqueOrThrow({ where: { id: u.id } })).locale).toBe("fr");
    await expect(db.user.update({ where: { id: u.id }, data: { locale: "de" } })).rejects.toThrow(); // only en/fr (database check)
  });
});

describe("password-reset emails (D-073)", () => {
  const request = (a: AppAuth, email: string) =>
    a.handler(
      new Request(`${ORIGIN.HOUSING}/api/auth/request-password-reset`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: ORIGIN.HOUSING },
        body: JSON.stringify({ email, redirectTo: "/reset-password" }),
      }),
    );
  const user = async (locale: "en" | "fr" | null) =>
    db.user.create({
      data: { email: `reset-${randomUUID()}@example.test`, displayName: "Reset", locale },
    });
  const lastLog = (userId: string) =>
    db.notification.findFirstOrThrow({
      where: { recipientUserId: userId, type: "auth.password-reset" },
      orderBy: { createdAt: "desc" },
    });

  it("sends the link in the person's language and logs it as sent, without the link", async () => {
    const sent: { to: string; subject: string; text: string }[] = [];
    const a = createAppAuth({
      app: "HOUSING",
      db,
      secret: "test-secret-".padEnd(48, "x"),
      baseURL: ORIGIN.HOUSING,
      disableRateLimit: true,
      mailer: { send: async (m) => (sent.push(m), { messageId: "test-1" }) },
    });
    const fr = await user("fr");
    expect((await request(a, fr.email)).status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.to).toBe(fr.email);
    expect(sent[0]!.subject).toBe("Réinitialiser votre mot de passe TG Housing");
    expect(sent[0]!.text).toContain(`${ORIGIN.HOUSING}/api/auth/reset-password/`);
    const log = await lastLog(fr.id);
    expect(log).toMatchObject({ status: "SENT", channel: "EMAIL" });
    expect(log.body).not.toContain("reset-password/"); // the token never lands in the log

    const en = await user("en");
    await request(a, en.email);
    expect(sent[1]!.subject).toBe("Reset your TG Housing password");
  });

  it("records a failed send, and the visitor sees the same answer", async () => {
    const a = createAppAuth({
      app: "HOUSING",
      db,
      secret: "test-secret-".padEnd(48, "x"),
      baseURL: ORIGIN.HOUSING,
      disableRateLimit: true,
      mailer: {
        send: async () => {
          throw new Error("Invalid login: 535 bad credentials");
        },
      },
    });
    const u = await user(null);
    expect((await request(a, u.email)).status).toBe(200);
    expect(await lastLog(u.id)).toMatchObject({ status: "FAILED" });
  });
});
