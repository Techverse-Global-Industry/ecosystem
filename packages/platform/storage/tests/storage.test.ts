import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  checkUpload,
  createLocalStorage,
  newObjectKey,
  safeFileName,
  sniffType,
  UPLOAD_POLICIES,
} from "../src/index.ts";

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const pdf = new TextEncoder().encode("%PDF-1.7\n...");
const html = new TextEncoder().encode("<html><script>alert(1)</script>");
const exe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]);

describe("upload validation", () => {
  it("detects types from bytes, not names", () => {
    expect(sniffType(png)).toBe("image/png");
    expect(sniffType(pdf)).toBe("application/pdf");
    expect(sniffType(html)).toBeNull();
  });
  it("rejects HTML/executables even when named like an image", () => {
    expect(
      checkUpload({ name: "receipt.jpg", bytes: html }, UPLOAD_POLICIES.evidence),
    ).toMatchObject({ ok: false, reason: "TYPE_NOT_ALLOWED" });
    expect(
      checkUpload({ name: "receipt.png", bytes: exe }, UPLOAD_POLICIES.evidence),
    ).toMatchObject({ ok: false, reason: "TYPE_NOT_ALLOWED" });
  });
  it("enforces size limits and rejects empty files", () => {
    expect(
      checkUpload({ name: "a.pdf", bytes: new Uint8Array() }, UPLOAD_POLICIES.evidence),
    ).toMatchObject({ ok: false, reason: "EMPTY" });
    const big = new Uint8Array(UPLOAD_POLICIES.evidence.maxBytes + 1);
    big.set(pdf);
    expect(checkUpload({ name: "a.pdf", bytes: big }, UPLOAD_POLICIES.evidence)).toMatchObject({
      ok: false,
      reason: "TOO_LARGE",
    });
  });
  it("produces safe display names with the real extension", () => {
    expect(safeFileName("../../etc/Reçu MoMo (1).exe", "image/png")).toBe("Recu-MoMo-1.png");
    expect(checkUpload({ name: "photo.JPG", bytes: png }, UPLOAD_POLICIES.evidence)).toMatchObject({
      ok: true,
      safeName: "photo.png",
      contentType: "image/png",
    });
  });
});

describe("local storage", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "tv-storage-"));
  afterAll(() => rmSync(root, { recursive: true, force: true }));
  const store = createLocalStorage(root);

  it("round-trips an object and never overwrites", async () => {
    const key = newObjectKey("evidence/techverse", ".png");
    await store.put(key, png, "image/png");
    expect((await store.get(key))?.bytes).toEqual(png);
    await expect(store.put(key, pdf, "application/pdf")).rejects.toThrow();
  });
  it("refuses keys that try to escape the root or contain user input", async () => {
    for (const bad of [
      "../secret.txt",
      "/etc/passwd",
      "evidence/../../x.png",
      "Evidence/2026/x.png",
    ]) {
      await expect(store.get(bad)).rejects.toThrow(/Invalid object key/);
    }
    expect(() => newObjectKey("../x", ".png")).toThrow();
  });
});
