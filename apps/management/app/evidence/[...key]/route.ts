import { policies } from "@techverse/domain-ledger";
import { currentActor } from "../../../server/auth.ts";
import { db } from "../../../server/db.ts";
import { storage } from "../../../server/storage.ts";

/** Evidence attached to a ledger transaction — TG Management admins (with 2FA) only. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const actor = await currentActor();
  if (!policies.canViewLedger(actor)) return new Response("Not found", { status: 404 });
  const key = (await params).key.join("/");
  const ev = await db.transactionEvidence.findFirst({ where: { storageKey: key } });
  if (!ev) return new Response("Not found", { status: 404 });
  const obj = await storage.get(key);
  if (!obj) return new Response("Evidence file missing", { status: 410 });
  return new Response(new Uint8Array(obj.bytes), {
    headers: {
      "content-type": ev.contentType,
      "content-disposition": "inline",
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
      "content-security-policy":
        "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
