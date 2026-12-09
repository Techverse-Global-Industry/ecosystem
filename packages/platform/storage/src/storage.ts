import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Private object storage. Nothing here is public: apps serve objects only
 * through authorization-aware routes (or, with R2, short-lived signed URLs).
 */
export interface ObjectStorage {
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<{ bytes: Uint8Array; sizeBytes: number } | null>;
  delete(key: string): Promise<void>;
  /** Short-lived URL when the backend supports it (R2). `null` → stream through the app. */
  signedUrl(
    key: string,
    opts: { expiresInSeconds: number; downloadName?: string },
  ): Promise<string | null>;
}

const KEY = /^[a-z0-9-]+(\/[a-z0-9-]+)*\/[0-9a-f-]{36}\.[a-z0-9]{2,5}$/;

export function assertValidKey(key: string): void {
  if (!KEY.test(key)) throw new Error("Invalid object key");
}

/**
 * Development driver: files on local disk outside any public folder. Keys are
 * validated, so they can never escape the root (no `..`, no absolute paths).
 * Production uses the R2 driver (pending approval, D-036).
 */
export function createLocalStorage(root: string): ObjectStorage {
  const resolve = (key: string) => {
    assertValidKey(key);
    const full = path.resolve(root, key);
    if (!full.startsWith(path.resolve(root) + path.sep)) throw new Error("Invalid object key");
    return full;
  };
  return {
    async put(key, bytes) {
      const full = resolve(key);
      await mkdir(path.dirname(full), { recursive: true });
      await writeFile(full, bytes, { flag: "wx" }); // never overwrite an existing object
    },
    async get(key) {
      const full = resolve(key);
      try {
        const [bytes, s] = await Promise.all([readFile(full), stat(full)]);
        return { bytes: new Uint8Array(bytes), sizeBytes: s.size };
      } catch {
        return null;
      }
    },
    async delete(key) {
      await rm(resolve(key), { force: true });
    },
    async signedUrl() {
      return null;
    },
  };
}
