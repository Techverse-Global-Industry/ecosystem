import { describe, expect, it } from "vitest";
import { allowedRoles } from "@techverse/testing";
import { policies as p } from "../src/index.ts";

describe("ops policies (every role)", () => {
  it("planning and comments: TG Management admins with 2FA only", () => {
    expect(allowedRoles(p.canUsePlanning)).toEqual(["mgmtAdmin"]);
    expect(allowedRoles(p.canComment)).toEqual(["mgmtAdmin"]);
  });
  it("nobody deletes comments", () => {
    expect(allowedRoles(p.canDeleteComment)).toEqual([]);
  });
});
