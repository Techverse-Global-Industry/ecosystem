import { describe, expect, it } from "vitest";
import { nextPeriodStart, rentPeriod } from "../src/index.ts";

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const iso = (x: Date) => x.toISOString().slice(0, 10);

describe("rent is paid in whole months (D-050)", () => {
  it("covers whole months from the start date", () => {
    expect(iso(rentPeriod(d("2027-01-01"), 1).end)).toBe("2027-01-31");
    expect(iso(rentPeriod(d("2027-01-01"), 2).end)).toBe("2027-02-28");
    expect(iso(rentPeriod(d("2027-01-15"), 2).end)).toBe("2027-03-14");
    expect(iso(rentPeriod(d("2027-11-10"), 3).end)).toBe("2028-02-09");
    expect(iso(rentPeriod(d("2027-01-01"), 12).end)).toBe("2027-12-31");
  });

  it("starts at the next due date, or the first due day after moving in", () => {
    expect(
      iso(nextPeriodStart({ nextDueDate: d("2027-04-05"), startDate: d("2026-01-01"), dueDay: 5 })),
    ).toBe("2027-04-05");
    expect(iso(nextPeriodStart({ nextDueDate: null, startDate: d("2027-01-10"), dueDay: 5 }))).toBe(
      "2027-02-05",
    );
    expect(iso(nextPeriodStart({ nextDueDate: null, startDate: d("2027-01-05"), dueDay: 5 }))).toBe(
      "2027-01-05",
    );
  });
});
