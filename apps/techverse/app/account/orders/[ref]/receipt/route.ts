import { getReceipt } from "@techverse/domain-catalog";
import { currentActor } from "../../../../../server/auth.ts";
import { db } from "../../../../../server/db.ts";
import { renderReceiptPdf } from "../../../../../server/receipt-pdf.ts";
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
  const pdf = await renderReceiptPdf({
    receiptNumber: receipt.receiptNumber,
    issuedAt: receipt.issuedAt,
    orderReference: order.reference,
    transactionReference:
      (txn?.payload as { transactionReference?: string } | undefined)?.transactionReference ?? null,
    payer: order.customer.displayName,
    payerEmail: order.customer.email,
    item: order.project.title,
    itemCode: order.project.code,
    amount: fcfa(order.amount),
    method: payment?.method ?? "—",
    payerReference: payment?.reference ?? null,
    verifiedAt: payment?.verifiedAt ?? null,
  });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${receipt.receiptNumber}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}
