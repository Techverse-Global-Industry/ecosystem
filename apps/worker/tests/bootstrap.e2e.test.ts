import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type Db } from "@techverse/platform-db";
import { testDatabaseUrl } from "@techverse/testing";
import { bootstrap, CATEGORIES } from "../scripts/bootstrap.ts";

let db: Db;
beforeAll(() => {
  db = createDb(testDatabaseUrl());
});
afterAll(() => db.$disconnect());

describe("production bootstrap (D-066)", () => {
  it("creates the ledger setup and the first admin once, and refuses a second first admin", async () => {
    // Earlier tests may have left admins; start from none.
    await db.roleMembership.updateMany({
      where: { app: "MANAGEMENT", role: "MANAGEMENT_ADMIN", revokedAt: null },
      data: { revokedAt: new Date() },
    });
    const email = `first-${randomUUID().slice(0, 8)}@example.com`;
    const invite = `https://chat.whatsapp.com/Test${randomUUID().slice(0, 8)}`;
    const user = await bootstrap(db, {
      email: email.toUpperCase(),
      name: "First Admin",
      whatsapp: invite,
    });
    expect(user.email).toBe(email);
    const roles = await db.roleMembership.findMany({ where: { userId: user.id, revokedAt: null } });
    expect(roles.map((r) => `${r.app}:${r.role}`).sort()).toEqual([
      "HOUSING:HOUSING_ADMIN",
      "MANAGEMENT:MANAGEMENT_ADMIN",
      "TECHVERSE:CONTENT_ADMIN",
    ]);
    expect(await db.businessEntity.count({ where: { code: { in: ["TVG", "TGH"] } } })).toBe(2);
    expect(
      await db.transactionCategory.count({
        where: { slug: { in: CATEGORIES.map((c) => c.slug) } },
      }),
    ).toBe(CATEGORIES.length);
    expect(await db.communityLink.findFirst({ where: { url: invite } })).toMatchObject({
      publication: "PUBLISHED",
      isPrimary: true,
    });

    // Re-running for the same person changes nothing; a different person is refused.
    await bootstrap(db, { email, name: "First Admin", whatsapp: invite });
    expect(await db.communityLink.count({ where: { url: invite } })).toBe(1);
    await expect(
      bootstrap(db, { email: "someone.else@example.com", name: "Other" }),
    ).rejects.toThrow(/already has admins/);
    expect(
      await db.auditLog.count({ where: { action: "staff.bootstrapped", targetId: user.id } }),
    ).toBe(2);
  });
});
