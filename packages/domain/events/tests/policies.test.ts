import { describe, expect, it } from "vitest";
import { allowedRoles, IDS } from "@techverse/testing";
import { policies as p } from "../src/index.ts";

const own = (status: Parameters<typeof p.canEditEvent>[1]["status"]) => ({
  creatorUserId: IDS.creatorA,
  status,
});

describe("event policies (every role)", () => {
  it("only event creators and housing admins (with 2FA) create events", () => {
    expect(allowedRoles(p.canCreateEvent)).toEqual(["creatorA", "creatorB", "housingAdmin"]);
  });
  it("a creator edits only their own draft or rejected event", () => {
    expect(allowedRoles((a) => p.canEditEvent(a, own("DRAFT")))).toEqual([
      "creatorA",
      "housingAdmin",
    ]);
    expect(allowedRoles((a) => p.canEditEvent(a, own("REJECTED")))).toEqual([
      "creatorA",
      "housingAdmin",
    ]);
    expect(allowedRoles((a) => p.canEditEvent(a, own("SUBMITTED")))).toEqual(["housingAdmin"]);
    expect(allowedRoles((a) => p.canEditEvent(a, own("PUBLISHED")))).toEqual(["housingAdmin"]);
  });
  it("only the owner submits for approval", () => {
    expect(allowedRoles((a) => p.canSubmitEvent(a, own("DRAFT")))).toEqual(["creatorA"]);
    expect(allowedRoles((a) => p.canSubmitEvent(a, own("SUBMITTED")))).toEqual([]);
  });
  it("only housing admins approve/reject/publish — creators cannot publish themselves", () => {
    expect(allowedRoles(p.canReviewEvent)).toEqual(["housingAdmin"]);
  });
  it("unpublished events stay private to their creator and admins", () => {
    expect(allowedRoles((a) => p.canViewEvent(a, own("SUBMITTED")))).toEqual([
      "creatorA",
      "housingAdmin",
    ]);
    expect(allowedRoles((a) => p.canViewEvent(a, own("PUBLISHED")))).toHaveLength(14);
  });
});
