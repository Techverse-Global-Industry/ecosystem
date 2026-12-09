import { randomUUID } from "node:crypto";

/** What a kind of upload may contain (spec §32: validate type and size, safe names, never serve code). */
export interface UploadPolicy {
  maxBytes: number;
  types: readonly KnownType[];
}

export type KnownType =
  "image/jpeg" | "image/png" | "image/webp" | "application/pdf" | "application/zip";

const EXT: Record<KnownType, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
  "application/zip": ".zip",
};

export const UPLOAD_POLICIES = {
  /** Payment evidence (MoMo screenshots, transfer slips). */
  evidence: {
    maxBytes: 10 * 1024 * 1024,
    types: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
  },
  /** Marketplace resource files. */
  projectFile: {
    maxBytes: 200 * 1024 * 1024,
    types: ["application/pdf", "application/zip", "image/png", "image/jpeg"],
  },
  /** Public images (flyers, previews). */
  image: { maxBytes: 8 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] },
} as const satisfies Record<string, UploadPolicy>;

/** Detect the real type from the file's first bytes; the browser's claimed type is not trusted. */
export function sniffType(bytes: Uint8Array): KnownType | null {
  const b = bytes;
  const at = (i: number, ...v: number[]) => v.every((x, j) => b[i + j] === x);
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  if (at(0, 0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf";
  if (at(0, 0x50, 0x4b, 0x03, 0x04)) return "application/zip";
  return null;
}

/** A display name with no path parts, control characters or odd symbols. */
export function safeFileName(name: string, type: KnownType): string {
  const base = name.split(/[\\/]/).pop() ?? "file";
  const stem = base
    .replace(/\.[^.]*$/, "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9 _-]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
  return `${stem || "file"}${EXT[type]}`;
}

export type UploadCheck =
  | { ok: true; contentType: KnownType; sizeBytes: number; safeName: string; extension: string }
  | { ok: false; reason: "EMPTY" | "TOO_LARGE" | "TYPE_NOT_ALLOWED"; message: string };

export function checkUpload(
  file: { name: string; bytes: Uint8Array },
  policy: UploadPolicy,
): UploadCheck {
  const size = file.bytes.byteLength;
  if (size === 0) return { ok: false, reason: "EMPTY", message: "The file is empty." };
  if (size > policy.maxBytes)
    return {
      ok: false,
      reason: "TOO_LARGE",
      message: `The file is larger than ${Math.round(policy.maxBytes / 1024 / 1024)} MB.`,
    };
  const type = sniffType(file.bytes);
  if (!type || !policy.types.includes(type)) {
    return {
      ok: false,
      reason: "TYPE_NOT_ALLOWED",
      message: `Allowed: ${policy.types.map((t) => EXT[t].slice(1).toUpperCase()).join(", ")}.`,
    };
  }
  return {
    ok: true,
    contentType: type,
    sizeBytes: size,
    safeName: safeFileName(file.name, type),
    extension: EXT[type],
  };
}

/** Unguessable storage key, e.g. `evidence/techverse/2026/9b1c….jpg`. Keys never contain user input. */
export function newObjectKey(prefix: string, extension: string, at = new Date()): string {
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(prefix))
    throw new Error(`Invalid storage prefix: ${prefix}`);
  return `${prefix}/${at.getUTCFullYear()}/${randomUUID()}${extension}`;
}
