import { describe, expect, it } from "vitest";
import { allowedRoles } from "@techverse/testing";
import { policies as p } from "../src/index.ts";

describe("ledger policies (every role)", () => {
  const checks = {
    canViewLedger: p.canViewLedger,
    canRecordTransaction: p.canRecordTransaction,
    canVerifyTransaction: p.canVerifyTransaction,
    canAdjustTransaction: p.canAdjustTransaction,
    canManageBusinessSetup: p.canManageBusinessSetup,
    canViewAuditTrail: p.canViewAuditTrail,
    canExportReports: p.canExportReports,
  };
  for (const [name, check] of Object.entries(checks)) {
    it(`${name}: only a TG Management admin who passed 2FA`, () => {
      // Not housing admins, not event creators (no finance access, spec §9), not the worker.
      expect(allowedRoles(check)).toEqual(["mgmtAdmin"]);
    });
  }
});
