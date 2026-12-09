import { authorizeListingPhoto } from "@techverse/domain-property";
import { currentActor } from "../../../server/auth.ts";
import { db } from "../../../server/db.ts";
import { storage } from "../../../server/storage.ts";

/** Listing photos: public only when the listing is published (drafts: housing admins). */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  const media = await authorizeListingPhoto(db, await currentActor(), key);
  if (!media) return new Response("Not found", { status: 404 });
  const obj = await storage.get(key);
  if (!obj) return new Response("Not found", { status: 404 });
  const type = key.endsWith(".png")
    ? "image/png"
    : key.endsWith(".webp")
      ? "image/webp"
      : "image/jpeg";
  return new Response(new Uint8Array(obj.bytes), {
    headers: {
      "content-type": type,
      "cache-control": "public, max-age=3600",
      "x-content-type-options": "nosniff",
    },
  });
}
