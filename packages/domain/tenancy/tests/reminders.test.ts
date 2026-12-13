import { describe, expect, it } from "vitest";
import { beninToday, reminderMessage, reminderStageFor } from "../src/index.ts";

const due = new Date("2027-03-15T00:00:00Z");
const day = (d: string) => new Date(`${d}T00:00:00Z`);
const stage = (d: string) => reminderStageFor(due, day(d))?.key ?? null;

describe("rent reminder schedule (spec §16: 10/5/3 days, due date, overdue)", () => {
  it("picks the stage for each day around the due date", () => {
    expect(stage("2027-03-04")).toBeNull(); // 11 days before
    expect(stage("2027-03-05")).toBe("d10");
    expect(stage("2027-03-09")).toBe("d10");
    expect(stage("2027-03-10")).toBe("d5");
    expect(stage("2027-03-12")).toBe("d3");
    expect(stage("2027-03-15")).toBe("due");
    expect(stage("2027-03-16")).toBe("overdue");
    expect(stage("2027-05-01")).toBe("overdue");
  });

  it("uses the Benin calendar day (UTC+1)", () => {
    expect(beninToday(new Date("2027-03-14T22:59:00Z")).toISOString()).toBe(
      "2027-03-14T00:00:00.000Z",
    );
    expect(beninToday(new Date("2027-03-14T23:00:00Z")).toISOString()).toBe(
      "2027-03-15T00:00:00.000Z",
    );
  });

  it("writes clear messages with the amount, unit and date", () => {
    const t = {
      amount: { toFixed: () => "75000" },
      currency: "XOF",
      dueDate: due,
      unit: "Résidence Fidjrossè — Room 3",
    };
    const d10 = reminderMessage({ key: "d10", offsetDays: -10 }, t);
    expect(d10.title).toBe("Rent due in 10 days");
    expect(d10.body).toContain("75 000 F");
    expect(d10.body).toContain("Room 3");
    expect(d10.body).toContain("15 Mar");
    const fr = reminderMessage({ key: "overdue", offsetDays: 1 }, t, "fr");
    expect(fr.title).toBe("Loyer en retard");
    expect(fr.body).toContain("75 000 F");
    expect(fr.body).toContain("15 mars");
    expect(reminderMessage({ key: "overdue", offsetDays: 1 }, t).title).toBe("Rent overdue");
  });
});
