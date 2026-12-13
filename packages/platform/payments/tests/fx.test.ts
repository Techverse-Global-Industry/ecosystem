import { describe, expect, it } from "vitest";
import { convertUp, coversAmount } from "../src/index.ts";

describe("naira conversion (D-071)", () => {
  it("multiplies exactly and rounds up to a whole naira", () => {
    expect(convertUp("15000", "2.65")).toBe("39750");
    expect(convertUp("15000.00", "2.650000")).toBe("39750");
    expect(convertUp("10000", "2.6543")).toBe("26543");
    expect(convertUp("1", "2.000001")).toBe("3"); // 2.000001 → never less than the price
    expect(convertUp("45000", "2.6")).toBe("117000");
    expect(convertUp("0.10", "3")).toBe("1");
  });
  it("accepts a payment that covers the price, refuses less", () => {
    expect(coversAmount("39750", "15000", "2.65")).toBe(true);
    expect(coversAmount("40000", "15000", "2.65")).toBe(true);
    expect(coversAmount("39749", "15000", "2.65")).toBe(false);
  });
  it("rejects malformed numbers", () => {
    expect(() => convertUp("1e5", "2")).toThrow();
    expect(() => convertUp("100", "2.0000001")).toThrow();
  });
});
