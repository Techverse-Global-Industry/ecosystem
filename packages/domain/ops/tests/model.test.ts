import { describe, expect, it } from "vitest";
import { canMoveTask, TASK_STATUSES } from "../src/index.ts";

describe("planning statuses (spec §27)", () => {
  it("open tasks move freely between open and closing statuses", () => {
    expect(canMoveTask("BACKLOG", "IN_PROGRESS")).toBe(true);
    expect(canMoveTask("BLOCKED", "REVIEW")).toBe(true);
    expect(canMoveTask("REVIEW", "COMPLETED")).toBe(true);
    expect(canMoveTask("PLANNED", "CANCELLED")).toBe(true);
  });
  it("closed tasks only reopen to backlog; no-op moves are refused", () => {
    for (const to of TASK_STATUSES) {
      expect(canMoveTask("COMPLETED", to)).toBe(to === "BACKLOG");
      expect(canMoveTask("CANCELLED", to)).toBe(to === "BACKLOG");
    }
    expect(canMoveTask("PLANNED", "PLANNED")).toBe(false);
  });
});
