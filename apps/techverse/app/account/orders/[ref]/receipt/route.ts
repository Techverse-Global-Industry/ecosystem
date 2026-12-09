import { getReceipt } from "@techverse/domain-catalog";
import { currentActor } from "../../../../../server/auth.ts";
import { db } from "../../../../../server/db.ts";
import { renderReceiptPdf } from "@techverse/platform-documents";
import { fcfa } from "../../../../../server/format.ts";

/** Receipt PDF: only the customer (or a content admin) may download it. */
export async function GET(_req: Request, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const actor = await currentActor();
  const data = await getReceipt(db, actor, ref);
  if (!data) return new Response("Not found", { status: 404 });
  const { order, receipt, payment } = data;
  const txn = payment
    ? await db.outboxEvent.findUnique({
        where: { idempotencyKey: `payment.verified:${payment.id}` },
        select: { payload: true },
      })
    : null;
  const method =
    payment?.method === "MOBILE_MONEY"
      ? "Mobile Money"
      : payment?.method === "BANK_TRANSFER"
        ? "Bank transfer"
        : (payment?.method ?? "—");
  const when = (d: Date) => d.toLocaleString("en-GB", { timeZone: "Africa/Porto-Novo" });
  const transactionReference = (txn?.payload as { transactionReference?: string } | undefined)
    ?.transactionReference;
  const pdf = await renderReceiptPdf({
    issuer: "TechVerse Global",
    subtitle: "Projects & learning resources",
    receiptNumber: receipt.receiptNumber,
    rows: [
      ["Issued", when(receipt.issuedAt)],
      ["Order", order.reference],
      ...(transactionReference
        ? ([["Transaction", transactionReference]] as [string, string][])
        : []),
      ["Received from", `${order.customer.displayName} (${order.customer.email})`],
      ["Item", order.project.title],
      ["Code", order.project.code],
      ["Payment method", method],
      ...(payment?.reference
        ? ([["Payment reference", payment.reference]] as [string, string][])
        : []),
      ...(payment?.verifiedAt
        ? ([["Verified", when(payment.verifiedAt)]] as [string, string][])
        : []),
    ],
    amount: fcfa(order.amount),
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${receipt.receiptNumber}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}
