import { getManagementReceipt } from "@techverse/domain-ledger";
import { renderReceiptPdf } from "@techverse/platform-documents";
import { currentActor } from "../../../../server/auth.ts";
import { db } from "../../../../server/db.ts";
import { day, fcfa } from "../../../../server/format.ts";

/** TGM receipt PDF for income recorded directly in TG Management. Admins only (404 otherwise). */
export async function GET(_req: Request, { params }: { params: Promise<{ number: string }> }) {
  const number = (await params).number;
  if (!/^TGM-RCT-\d{4}-\d{6}$/.test(number)) return new Response("Not found", { status: 404 });
  let r;
  try {
    r = await getManagementReceipt(db, await currentActor(), number);
  } catch {
    return new Response("Not found", { status: 404 });
  }
  if (!r) return new Response("Not found", { status: 404 });
  const t = r.transaction;
  const opt = (k: string, v: string | null | undefined): [string, string][] => (v ? [[k, v]] : []);
  const pdf = await renderReceiptPdf({
    issuer: t.businessEntity.name,
    subtitle: "Payment receipt · issued through TG Management",
    receiptNumber: r.receiptNumber,
    rows: [
      ["Issued", r.issuedAt.toLocaleString("en-GB", { timeZone: "Africa/Porto-Novo" })],
      ["Transaction", t.reference],
      ["Date of payment", day(t.occurredAt)],
      ["For", t.category.name],
      ...opt("Received from", t.customerRef?.displayName),
      ...opt("Property", t.propertyRef?.label),
      ...opt("Method", t.paymentMethod),
      ...opt("Reference", t.paymentReference),
    ],
    amount: fcfa(t.amount).replace(/F$/, "FCFA"),
  });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${r.receiptNumber}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}
