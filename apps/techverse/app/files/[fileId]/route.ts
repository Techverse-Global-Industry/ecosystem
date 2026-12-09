import { authorizeDownload } from "@techverse/domain-catalog";
import { currentActor } from "../../../server/auth.ts";
import { db } from "../../../server/db.ts";
import { storage } from "../../../server/storage.ts";

/**
 * Secure download (spec §5): checked against a server-side entitlement on every
 * request and logged. Unknown ids and unauthorized requests both get 404.
 */
export async function GET(req: Request, { params }: { params: Promise<{ fileId: string }> }) {
  const { fileId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(fileId)) return new Response("Not found", { status: 404 });
  const actor = await currentActor();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const file = await authorizeDownload(db, actor, fileId, ip);
  if (!file) return new Response("Not found", { status: 404 });

  const signed = await storage.signedUrl(file.storageKey, {
    expiresInSeconds: 300,
    downloadName: file.fileName,
  });
  if (signed) return Response.redirect(signed, 302);
  const obj = await storage.get(file.storageKey);
  if (!obj) return new Response("File missing — please contact TechVerse.", { status: 410 });
  return new Response(new Uint8Array(obj.bytes), {
    headers: {
      "content-type": file.contentType,
      "content-length": String(obj.sizeBytes),
      "content-disposition": attachment(file.fileName),
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
    },
  });
}

/**
 * RFC 6266 header that survives any file name: an ASCII fallback plus the exact UTF-8 name.
 * (A raw non-Latin-1 character in a header value makes the response throw.)
 */
function attachment(name: string) {
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "") || "download";
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}
