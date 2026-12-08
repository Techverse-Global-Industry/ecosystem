import { describe, expect, it } from "vitest";
import { ForbiddenError, requireRole, type Actor } from "../src/index.ts";

const admin = (twoFactorVerified: boolean): Actor => ({
  kind: "user",
  userId: "u1",
  label: "Admin",
  roles: [{ app: "MANAGEMENT", role: "MANAGEMENT_ADMIN" }],
  twoFactorVerified,
});

describe("requireRole", () => {
  it("allows a management admin who passed 2FA", () => {
    expect(() => requireRole(admin(true), "MANAGEMENT", "MANAGEMENT_ADMIN")).not.toThrow();
  });
  it("blocks a management admin without 2FA", () => {
    expect(() => requireRole(admin(false), "MANAGEMENT", "MANAGEMENT_ADMIN")).toThrow(/Two-factor/);
  });
  it("blocks roles held in a different app", () => {
    expect(() => requireRole(admin(true), "HOUSING", "HOUSING_ADMIN")).toThrow(ForbiddenError);
  });
  it("blocks public and system actors", () => {
    expect(() => requireRole({ kind: "public" }, "HOUSING", "TENANT")).toThrow(ForbiddenError);
    expect(() => requireRole({ kind: "system", label: "worker" }, "HOUSING", "TENANT")).toThrow(
      ForbiddenError,
    );
  });
});
