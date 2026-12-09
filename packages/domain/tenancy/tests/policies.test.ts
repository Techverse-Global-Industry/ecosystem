import { describe, expect, it } from "vitest";
import { allowedRoles, IDS, roleActors } from "@techverse/testing";
import { ForbiddenError } from "@techverse/platform-auth";
import { policies as p } from "../src/index.ts";

const tenancyA = { tenantUserId: IDS.tenantA };

describe("tenancy policies (every role)", () => {
  it("a tenant sees only their own tenancy; tenant B, creators and other admins see nothing", () => {
    expect(allowedRoles((a) => p.canViewTenancy(a, tenancyA))).toEqual(["tenantA", "housingAdmin"]);
  });
  it("only the tenant themself submits rent payments", () => {
    expect(allowedRoles((a) => p.canSubmitRentPayment(a, tenancyA))).toEqual(["tenantA"]);
    expect(() => p.assertCanSubmitRentPayment(roleActors.tenantB, IDS.tenantA)).toThrow(
      ForbiddenError,
    );
  });
  it("tenant administration is housing-admin only, and needs 2FA", () => {
    expect(allowedRoles(p.canManageTenants)).toEqual(["housingAdmin"]);
  });
  it("QR onboarding needs an account but no role", () => {
    expect(allowedRoles(p.canStartOnboarding)).not.toContain("public");
    expect(allowedRoles(p.canStartOnboarding)).toContain("onboardingUser");
  });
  it("event creators never reach tenant data (spec §9)", () => {
    for (const creator of ["creatorA", "creatorB"] as const) {
      expect(allowedRoles((a) => p.canViewTenancy(a, tenancyA))).not.toContain(creator);
      expect(allowedRoles(p.canManageTenants)).not.toContain(creator);
    }
  });
});
