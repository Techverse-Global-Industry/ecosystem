/** Staff access against a real PostgreSQL: equal admins add and remove each other (D-066). */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type Db } from "@techverse/platform-db";
import { createAppAuth, type AppKey } from "@techverse/platform-auth";
import { allowedRoles, createUser, testDatabaseUrl, userActor } from "@techverse/testing";
import { addStaff, createStaffSetupLink, listStaff, policies, removeStaff } from "../src/index.ts";

let db: Db;
const SECRET = "test-secret-".padEnd(48, "x");
const ORIGIN = "http://localhost:3002";
const email = () => `staff-${randomUUID().slice(0, 8)}@example.com`;

beforeAll(() => {
  db = createDb(testDatabaseUrl());
});
afterAll(() => db.$disconnect());

async function admin(app: AppKey = "MANAGEMENT") {
  const role =
    app === "MANAGEMENT"
      ? "MANAGEMENT_ADMIN"
      : app === "HOUSING"
        ? "HOUSING_ADMIN"
        : "CONTENT_ADMIN";
  const u = await createUser(db);
  await db.roleMembership.create({ data: { userId: u.id, app, role } });
  return userActor(u.id, [[app, role]], { label: u.displayName });
}

describe("staff policies", () => {
  it("only each app's admins manage its staff", () => {
    expect(allowedRoles((a) => policies.canManageStaff(a, "MANAGEMENT"))).toEqual(["mgmtAdmin"]);
    expect(allowedRoles((a) => policies.canManageStaff(a, "HOUSING"))).toEqual(["housingAdmin"]);
    expect(allowedRoles((a) => policies.canManageStaff(a, "TECHVERSE"))).toEqual(["contentAdmin"]);
  });
});

describe("adding and removing staff", () => {
  it("adds a new person, refuses duplicates and wrong roles, and audits it", async () => {
    const a1 = await admin();
    const e = email();
    const r = await addStaff(db, a1, "MANAGEMENT", {
      email: `  ${e.toUpperCase()} `,
      displayName: "New Admin",
      role: "MANAGEMENT_ADMIN",
    });
    expect(r).toMatchObject({ email: e, created: true });
    await expect(
      addStaff(db, a1, "MANAGEMENT", {
        email: e,
        displayName: "New Admin",
        role: "MANAGEMENT_ADMIN",
      }),
    ).rejects.toMatchObject({ code: "ALREADY_STAFF" });
    await expect(
      addStaff(db, a1, "MANAGEMENT", { email: email(), displayName: "X Y", role: "TENANT" }),
    ).rejects.toMatchObject({ code: "INVALID_ROLE" });
    const list = await listStaff(db, a1, "MANAGEMENT");
    expect(list.find((s) => s.userId === r.userId)).toMatchObject({ hasSignedUp: false });
    expect(await db.auditLog.count({ where: { action: "staff.added", targetId: r.userId } })).toBe(
      1,
    );
  });

  it("refuses people who aren't admins of that app, and admins without 2FA", async () => {
    const housing = await admin("HOUSING");
    const input = { email: email(), displayName: "Some One", role: "MANAGEMENT_ADMIN" };
    await expect(addStaff(db, housing, "MANAGEMENT", input)).rejects.toThrow(/not allowed/);
    const u = await createUser(db);
    const no2fa = userActor(u.id, [["MANAGEMENT", "MANAGEMENT_ADMIN"]], {
      twoFactorVerified: false,
    });
    await expect(addStaff(db, no2fa, "MANAGEMENT", input)).rejects.toThrow(/not allowed/);
  });

  it("gives an existing account (a customer) the role without a second account", async () => {
    const a1 = await admin("TECHVERSE");
    const customer = await createUser(db);
    const r = await addStaff(db, a1, "TECHVERSE", {
      email: customer.email,
      displayName: "Ignored",
      role: "CONTENT_ADMIN",
    });
    expect(r).toMatchObject({ userId: customer.id, created: false });
  });

  it("runs the role's extra setup in the same transaction", async () => {
    const h = await admin("HOUSING");
    const e = email();
    await expect(
      addStaff(
        db,
        h,
        "HOUSING",
        { email: e, displayName: "Event Maker", role: "EVENT_CREATOR" },
        async () => {
          throw new Error("profile failed");
        },
      ),
    ).rejects.toThrow("profile failed");
    expect(await db.user.findUnique({ where: { email: e } })).toBeNull();
  });

  it("never removes yourself or the last admin; removal ends their sessions", async () => {
    const a1 = await admin("HOUSING");
    const mine = await db.roleMembership.findFirstOrThrow({
      where: { userId: (a1 as { userId: string }).userId },
    });
    await expect(removeStaff(db, a1, "HOUSING", mine.id)).rejects.toMatchObject({ code: "SELF" });

    const r = await addStaff(db, a1, "HOUSING", {
      email: email(),
      displayName: "Second Admin",
      role: "HOUSING_ADMIN",
    });
    await db.session.create({
      data: {
        userId: r.userId,
        app: "HOUSING",
        token: randomUUID(),
        expiresAt: new Date(Date.now() + 1e7),
      },
    });
    const theirs = await db.roleMembership.findFirstOrThrow({ where: { userId: r.userId } });
    await removeStaff(db, a1, "HOUSING", theirs.id);
    expect(
      (await db.roleMembership.findUniqueOrThrow({ where: { id: theirs.id } })).revokedAt,
    ).not.toBeNull();
    expect(await db.session.count({ where: { userId: r.userId, app: "HOUSING" } })).toBe(0);

    // With every other housing admin removed, the last one stays.
    const others = await db.roleMembership.findMany({
      where: { app: "HOUSING", role: "HOUSING_ADMIN", revokedAt: null, NOT: { id: mine.id } },
    });
    await db.roleMembership.updateMany({
      where: { id: { in: others.map((o) => o.id) } },
      data: { revokedAt: new Date() },
    });
    const a2 = userActor(r.userId, [["HOUSING", "HOUSING_ADMIN"]]);
    await expect(removeStaff(db, a2, "HOUSING", mine.id)).rejects.toMatchObject({
      code: "LAST_ADMIN",
    });
    await db.roleMembership.updateMany({
      where: { id: { in: others.map((o) => o.id) } },
      data: { revokedAt: null },
    });
  });
});

describe("set-password links", () => {
  it("lets a new staff member set a password once, then sign in", async () => {
    const a1 = await admin();
    const e = email();
    const { userId } = await addStaff(db, a1, "MANAGEMENT", {
      email: e,
      displayName: "Link User",
      role: "MANAGEMENT_ADMIN",
    });
    const opts = { app: "MANAGEMENT" as const, db, secret: SECRET, baseURL: ORIGIN };
    const { url, expiresAt } = await createStaffSetupLink(opts, a1, userId);
    expect(url.startsWith(`${ORIGIN}/api/auth/reset-password/`)).toBe(true);
    expect(expiresAt.getTime() - Date.now()).toBeGreaterThan(47 * 3600_000);
    const token = new URL(url).pathname.split("/").pop()!;

    const auth = createAppAuth({
      app: "MANAGEMENT",
      db,
      secret: SECRET,
      baseURL: ORIGIN,
      disableRateLimit: true,
    });
    const reset = (newPassword: string) =>
      auth.handler(
        new Request(`${ORIGIN}/api/auth/reset-password`, {
          method: "POST",
          headers: { "content-type": "application/json", origin: ORIGIN },
          body: JSON.stringify({ token, newPassword }),
        }),
      );
    expect((await reset("a-brand-new-passphrase")).status).toBe(200);
    expect((await reset("someone-else-tries-it")).status).toBe(400); // one use only

    const signIn = await auth.handler(
      new Request(`${ORIGIN}/api/auth/sign-in/email`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: ORIGIN },
        body: JSON.stringify({ email: e, password: "a-brand-new-passphrase" }),
      }),
    );
    expect(signIn.status).toBe(200);
    expect(
      (await listStaff(db, a1, "MANAGEMENT")).find((s) => s.userId === userId)?.hasSignedUp,
    ).toBe(true);
  });

  it("is only for staff of that app", async () => {
    const a1 = await admin();
    const customer = await createUser(db);
    await expect(
      createStaffSetupLink(
        { app: "MANAGEMENT", db, secret: SECRET, baseURL: ORIGIN },
        a1,
        customer.id,
      ),
    ).rejects.toMatchObject({ code: "NOT_STAFF" });
  });
});
