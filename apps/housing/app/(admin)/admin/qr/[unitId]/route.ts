import { getQrForPrint } from "@techverse/domain-tenancy";
import { renderQrPosterPdf } from "@techverse/platform-documents";
import { currentActor } from "../../../../../server/auth.ts";
import { db } from "../../../../../server/db.ts";
import { env } from "../../../../../server/env.ts";

/** Printable QR poster for a unit (spec §13). Housing admins only. */
export async function GET(_req: Request, { params }: { params: Promise<{ unitId: string }> }) {
  let qr;
  try {
    qr = await getQrForPrint(db, await currentActor(), (await params).unitId);
  } catch {
    return new Response("Not found", { status: 404 });
  }
  if (!qr) return new Response("No active QR for this unit", { status: 404 });
  const pdf = await renderQrPosterPdf({
    url: `${env.BETTER_AUTH_URL}/onboard/${qr.token}`,
    title: qr.unit.property.title,
    unit: qr.unit.name,
    reference: qr.unit.code,
    brand: "TG Housing",
  });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="qr-${qr.unit.code}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}
