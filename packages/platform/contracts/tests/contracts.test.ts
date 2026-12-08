import { describe, expect, it } from "vitest";
import { contracts, parseEventPayload, UnknownContractError, getContract } from "../src/index.ts";

const validSubmitted = {
  paymentId: "5d0f6a3e-8a1c-4f7e-9a51-1b2c3d4e5f60",
  paymentReference: "TGH-PAY-2026-000001",
  sourceSystem: "HOUSING",
  kind: "RENT",
  money: { amount: "45000.00", currency: "XOF" },
  paidAt: "2026-12-01T09:00:00.000Z",
  method: "MOBILE_MONEY",
  payerReference: "MTN-889201",
  payer: {
    userId: "8b9f2c1d-3e4f-4a5b-8c6d-7e8f9a0b1c2d",
    displayName: "Demo Tenant",
    phone: null,
    email: null,
  },
  property: null,
  period: { start: "2026-12-01", end: "2026-12-31" },
  submittedBy: { userId: "8b9f2c1d-3e4f-4a5b-8c6d-7e8f9a0b1c2d", label: "Demo Tenant" },
  evidence: [],
};

describe("contracts", () => {
  it("accepts a valid payment.submitted v1 payload", () => {
    expect(parseEventPayload("payment.submitted", 1, validSubmitted).money.amount).toBe("45000.00");
  });

  it("rejects float-like or negative money", () => {
    for (const amount of ["-5", "1.234", "abc", ""]) {
      expect(() =>
        parseEventPayload("payment.submitted", 1, {
          ...validSubmitted,
          money: { amount, currency: "XOF" },
        }),
      ).toThrow();
    }
  });

  it("throws on unknown type or version", () => {
    expect(() => getContract("nope.happened", 1)).toThrow(UnknownContractError);
    expect(() => getContract("payment.submitted", 99)).toThrow(UnknownContractError);
  });

  it("registers the four required contracts", () => {
    for (const t of [
      "payment.submitted",
      "payment.verified",
      "project.purchased",
      "event.approved",
    ]) {
      expect(contracts).toHaveProperty(t);
    }
  });
});
