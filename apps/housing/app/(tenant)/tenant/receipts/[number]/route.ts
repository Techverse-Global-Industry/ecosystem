import { getRentReceipt } from "@techverse/domain-tenancy";
import { renderReceiptPdf } from "@techverse/platform-documents";
import { currentActor } from "../../../../../server/auth.ts";
import { db } from "../../../../../server/db.ts";
import { fcfa, shortDate } from "../../../../../server/format.ts";

/** Rent receipt PDF (spec §23): the tenant (own) or a housing admin only. */
export async function GET(_req: Request, { params }: { params: Promise<{ number: string }> }) {
  const r = await getRentReceipt(db, await currentActor(), (await params).number);
  if (!r) return new Response("Not found", { status: 404 });
  const p = r.payment;
  const t = p.tenancy;
  const when = (d: Date) => d.toLocaleString("en-GB", { timeZone: "Africa/Porto-Novo" });
  const pdf = await renderReceiptPdf({
    issuer: "TG Housing",
    subtitle: "Rent receipt",
    receiptNumber: r.receiptNumber,
    accent: [0.035, 0.035, 0.52],
    rows: [
      ["Issued", when(r.issuedAt)],
      ["Payment", p.reference],
      ...(r.transactionReference
        ? ([["Transaction", r.transactionReference]] as [string, string][])
        : []),
      ["Tenant", t.tenant.fullName],
      ["Property / unit", `${t.unit.property.title} — ${t.unit.name}`],
      ["Period", `${shortDate(p.periodStart)} – ${shortDate(p.periodEnd)}`],
      [
        "Method",
        p.method === "MOBILE_MONEY"
          ? "Mobile Money"
          : p.method === "BANK_TRANSFER"
            ? "Bank transfer"
            : p.method.toLowerCase(),
      ],
      ...(p.payerReference ? ([["Reference", p.payerReference]] as [string, string][]) : []),
      ...(p.verifiedAt ? ([["Verified", when(p.verifiedAt)]] as [string, string][]) : []),
    ],
    amount: fcfa(p.amount).replace(/F$/, "FCFA"),
  });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${r.receiptNumber}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}
