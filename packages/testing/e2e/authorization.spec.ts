/**
 * Every role tries what it must not do (CLAUDE.md §4: backend authorization
 * enforces every sensitive operation; hiding a button is not security).
 */
import { expect, test, type Page } from "@playwright/test";
import { APPS, PEOPLE, signIn } from "./accounts.ts";

const path = (page: Page) => new URL(page.url()).pathname;

test.describe("signed out", () => {
  for (const [app, p] of [
    ["techverse", "/account"],
    ["techverse", "/admin/projects"],
    ["housing", "/tenant"],
    ["housing", "/admin"],
    ["management", "/"],
    ["management", "/ledger"],
  ] as const) {
    test(`${app}${p} sends you to sign in`, async ({ page }) => {
      await page.goto(`${APPS[app]}${p}`);
      expect(path(page)).toBe("/sign-in");
    });
  }

  test("a private file can't be downloaded", async ({ request }) => {
    const res = await request.get(`${APPS.techverse}/files/00000000-0000-4000-8000-000000000000`, {
      maxRedirects: 0,
    });
    expect([302, 303, 307, 401, 403, 404]).toContain(res.status());
  });
});

test.describe("TechVerse customer", () => {
  test("can't open the content admin or team pages", async ({ page, context }) => {
    expect((await signIn(context, "techverse", PEOPLE.student2)).ok()).toBe(true);
    for (const p of ["/admin/projects", "/admin/team", "/admin/categories"]) {
      await page.goto(`${APPS.techverse}${p}`);
      expect(path(page)).toBe("/no-access");
    }
  });

  test("can't see another customer's order, receipt or files", async ({ page, context }) => {
    await signIn(context, "techverse", PEOPLE.student2);
    // TV-ORD-2026-000001 belongs to student1 in the seed data.
    const order = await page.goto(`${APPS.techverse}/account/orders/TV-ORD-2026-000001`);
    expect(order?.status()).toBe(404);
    const receipt = await context.request.get(
      `${APPS.techverse}/account/orders/TV-ORD-2026-000001/receipt`,
      { maxRedirects: 0 },
    );
    expect(receipt.status()).toBeGreaterThanOrEqual(400);
  });

  test("can't get into TG Management or the housing admin", async ({ page, context }) => {
    const res = await signIn(context, "management", PEOPLE.student1);
    expect(res.status()).toBe(403); // refused before a session exists
    await signIn(context, "housing", PEOPLE.student1);
    await page.goto(`${APPS.housing}/admin`);
    expect(path(page)).toBe("/no-access");
  });
});

test.describe("tenant", () => {
  test("sees only their own home and can't open staff areas", async ({ page, context }) => {
    await signIn(context, "housing", PEOPLE.tenant1);
    await page.goto(`${APPS.housing}/tenant`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mawuli Kpadonou");
    for (const p of ["/admin", "/admin/tenants", "/creator"]) {
      await page.goto(`${APPS.housing}${p}`);
      expect(path(page)).toBe("/no-access");
    }
  });

  test("can't download another tenant's receipt", async ({ context }) => {
    await signIn(context, "housing", PEOPLE.tenant1);
    // TGH-RCT-2026-000001 belongs to tenant2 in the seed data.
    const res = await context.request.get(`${APPS.housing}/tenant/receipts/TGH-RCT-2026-000001`, {
      maxRedirects: 0,
    });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.headers()["content-type"] ?? "").not.toContain("pdf");
  });
});

test.describe("event creator", () => {
  test("has events only: no tenants, admin or finance", async ({ page, context }) => {
    await signIn(context, "housing", PEOPLE.creator);
    await page.goto(`${APPS.housing}/creator`);
    expect(path(page)).toBe("/creator");
    for (const p of ["/admin", "/admin/tenants", "/tenant"]) {
      await page.goto(`${APPS.housing}${p}`);
      expect(path(page)).toBe("/no-access");
    }
    expect((await signIn(context, "management", PEOPLE.creator)).status()).toBe(403);
  });
});

test.describe("admins without two-factor", () => {
  test("a housing admin is sent to set up 2FA before anything else", async ({ page, context }) => {
    await signIn(context, "housing", PEOPLE.housingAdminNo2fa);
    for (const p of ["/admin", "/admin/tenants", "/admin/team"]) {
      await page.goto(`${APPS.housing}${p}`);
      expect(path(page)).toBe("/account/security");
    }
  });

  test("a TG Management admin is sent to set up 2FA", async ({ page, context }) => {
    expect((await signIn(context, "management", PEOPLE.mgmtAdminNo2fa)).ok()).toBe(true);
    for (const p of ["/", "/ledger", "/verification", "/team"]) {
      await page.goto(`${APPS.management}${p}`);
      expect(path(page)).toBe("/account/security");
    }
  });
});

test.describe("content admin", () => {
  test("manages the marketplace but not housing", async ({ page, context }) => {
    await signIn(context, "techverse", PEOPLE.contentAdmin);
    await page.goto(`${APPS.techverse}/admin/projects`);
    expect(path(page)).toBe("/admin/projects");
    await signIn(context, "housing", PEOPLE.contentAdmin);
    await page.goto(`${APPS.housing}/admin`);
    expect(path(page)).toBe("/no-access");
  });
});
