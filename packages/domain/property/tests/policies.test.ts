import { describe, expect, it } from "vitest";
import { allowedRoles, IDS } from "@techverse/testing";
import { policies as p } from "../src/index.ts";

describe("property policies (every role)", () => {
  it("only published listings are public", () => {
    expect(allowedRoles((a) => p.canViewListing(a, { listingStatus: "PUBLISHED" }))).toHaveLength(
      14,
    );
    for (const s of ["DRAFT", "PENDING_REVIEW", "ARCHIVED"] as const) {
      expect(allowedRoles((a) => p.canViewListing(a, { listingStatus: s }))).toEqual([
        "housingAdmin",
      ]);
    }
  });
  it("agent details and listing management are housing-admin only (2FA required)", () => {
    expect(allowedRoles(p.canViewAgentDetails)).toEqual(["housingAdmin"]);
    expect(allowedRoles(p.canManageListings)).toEqual(["housingAdmin"]);
    expect(allowedRoles(p.canProcessPropertyRequest)).toEqual(["housingAdmin"]);
  });
  it("anyone can send a request basket, including visitors", () => {
    expect(allowedRoles(p.canSubmitPropertyRequest)).toHaveLength(14);
  });
  it("a request is visible to the person who sent it and housing admins", () => {
    expect(
      allowedRoles((a) => p.canViewPropertyRequest(a, { customerUserId: IDS.tenantA })),
    ).toEqual(["tenantA", "housingAdmin"]);
    expect(allowedRoles((a) => p.canViewPropertyRequest(a, { customerUserId: null }))).toEqual([
      "housingAdmin",
    ]);
  });
});
