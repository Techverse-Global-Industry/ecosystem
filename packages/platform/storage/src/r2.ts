import { AwsClient } from "aws4fetch";
import { assertValidKey, type ObjectStorage } from "./storage.ts";

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
}

/** Read R2 settings from the environment; `null` when any is missing. */
export function r2ConfigFromEnv(env: Record<string, string | undefined>): R2Config | null {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) return null;
  return {
    accountId: R2_ACCOUNT_ID,
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
    bucket: R2_BUCKET,
  };
}

const MAX_SIGNED_SECONDS = 15 * 60;

/**
 * Cloudflare R2 driver (S3 API, SigV4). The bucket stays private: reads go
 * through the apps' authorization-aware routes, or through a signed URL that
 * expires within 15 minutes.
 */
export function createR2Storage(cfg: R2Config): ObjectStorage {
  const client = new AwsClient({
    accessKeyId: cfg.accessKeyId,
    secretAccessKey: cfg.secretAccessKey,
    service: "s3",
    region: "auto",
  });
  const base = `https://${cfg.accountId}.r2.cloudflarestorage.com/${encodeURIComponent(cfg.bucket)}`;
  const url = (key: string) => {
    assertValidKey(key);
    return `${base}/${key}`;
  };

  return {
    async put(key, bytes, contentType) {
      const res = await client.fetch(url(key), {
        method: "PUT",
        body: new Blob([bytes as Uint8Array<ArrayBuffer>]),
        headers: {
          "content-type": contentType,
          // never overwrite an existing object (same guarantee as the local driver)
          "if-none-match": "*",
        },
      });
      if (!res.ok) throw new Error(`R2 put failed (${res.status})`);
    },
    async get(key) {
      const res = await client.fetch(url(key), { method: "GET" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`R2 get failed (${res.status})`);
      const bytes = new Uint8Array(await res.arrayBuffer());
      return { bytes, sizeBytes: bytes.byteLength };
    },
    async delete(key) {
      const res = await client.fetch(url(key), { method: "DELETE" });
      if (!res.ok && res.status !== 404) throw new Error(`R2 delete failed (${res.status})`);
    },
    async signedUrl(key, { expiresInSeconds, downloadName }) {
      const u = new URL(url(key));
      u.searchParams.set("X-Amz-Expires", String(Math.min(expiresInSeconds, MAX_SIGNED_SECONDS)));
      if (downloadName) {
        const safe = downloadName.replace(/[^\x20-\x7e]|["\\]/g, "_");
        u.searchParams.set(
          "response-content-disposition",
          `attachment; filename="${safe}"; filename*=UTF-8''${encodeURIComponent(downloadName)}`,
        );
      }
      const signed = await client.sign(new Request(u, { method: "GET" }), {
        aws: { signQuery: true },
      });
      return signed.url;
    },
  };
}
