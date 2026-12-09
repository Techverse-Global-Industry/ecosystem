/** Forbidden access from every role: only the listed roles may act. */
import { describe, expect, it } from "vitest";
import { allowedRoles, IDS } from "@techverse/testing";
import { policies as p } from "../src/index.ts";

describe("catalog policies (every role)", () => {
  it("everyone sees available and unavailable resources; only content admins see drafts and archived ones", () => {
    expect(allowedRoles((a) => p.canViewProject(a, { status: "AVAILABLE" }))).toHaveLength(14);
    expect(allowedRoles((a) => p.canViewProject(a, { status: "UNAVAILABLE" }))).toHaveLength(14);
    for (const status of ["DRAFT", "ARCHIVED"] as const) {
      expect(allowedRoles((a) => p.canViewProject(a, { status }))).toEqual(["contentAdmin"]);
    }
  });
  it("only content admins manage the catalogue", () => {
    expect(allowedRoles(p.canManageCatalog)).toEqual(["contentAdmin"]);
  });
  it("only signed-in customers place orders (not the public, tenants, creators or admins of other apps)", () => {
    expect(allowedRoles(p.canPlaceOrder)).toEqual(["customer", "otherCustomer"]);
  });
  it("an order is visible to its customer and content admins only", () => {
    expect(allowedRoles((a) => p.canViewOrder(a, { customerId: IDS.customer }))).toEqual([
      "customer",
      "contentAdmin",
    ]);
  });
  it("downloads require the caller's own active entitlement — no one else, not even admins", () => {
    expect(
      allowedRoles((a) => p.canDownload(a, { customerId: IDS.customer, revokedAt: null })),
    ).toEqual(["customer"]);
    expect(
      allowedRoles((a) => p.canDownload(a, { customerId: IDS.customer, revokedAt: new Date() })),
    ).toEqual([]);
    expect(allowedRoles((a) => p.canDownload(a, null))).toEqual([]);
  });
});
