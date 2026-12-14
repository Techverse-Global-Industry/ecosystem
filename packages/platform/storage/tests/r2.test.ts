import { describe, expect, it } from "vitest";
import { createR2Storage, r2ConfigFromEnv } from "../src/index.ts";

const cfg = { accountId: "acc", accessKeyId: "id", secretAccessKey: "secret", bucket: "b" };

describe("R2 driver", () => {
  it("is only configured when every setting is present", () => {
    expect(r2ConfigFromEnv({ R2_ACCOUNT_ID: "a", R2_ACCESS_KEY_ID: "b" })).toBeNull();
    expect(
      r2ConfigFromEnv({
        R2_ACCOUNT_ID: "a",
        R2_ACCESS_KEY_ID: "b",
        R2_SECRET_ACCESS_KEY: "c",
        R2_BUCKET: "d",
      }),
    ).toEqual({ accountId: "a", accessKeyId: "b", secretAccessKey: "c", bucket: "d" });
  });
  it("signs short-lived download links, capped at 15 minutes", async () => {
    const url = new URL(
      (await createR2Storage(cfg).signedUrl(
        "evidence/2026/0f8fad5b-d9cb-469f-a165-70867728950e.pdf",
        {
          expiresInSeconds: 86400,
          downloadName: 'reçu "x".pdf',
        },
      ))!,
    );
    expect(url.host).toBe("acc.r2.cloudflarestorage.com");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("900");
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);
    expect(url.searchParams.get("response-content-disposition")).toContain(
      'filename="re_u _x_.pdf"',
    );
    expect(url.toString()).not.toContain("secret");
  });
  it("rejects keys that could escape the bucket layout", async () => {
    await expect(createR2Storage(cfg).get("../other/x.pdf")).rejects.toThrow("Invalid object key");
  });
});
