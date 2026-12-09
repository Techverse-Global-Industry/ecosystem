import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export interface ReceiptData {
  receiptNumber: string;
  issuedAt: Date;
  orderReference: string;
  transactionReference: string | null;
  payer: string;
  payerEmail: string;
  item: string;
  itemCode: string;
  amount: string;
  method: string;
  payerReference: string | null;
  verifiedAt: Date | null;
}

/**
 * The standard PDF fonts only cover Windows-1252. Normalise spaces used by
 * French number formatting and replace anything else unencodable, so a name
 * or title with unusual characters can never break a receipt.
 */
const WIN_ANSI_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
export function toWinAnsi(s: string): string {
  return s
    .replace(/[\u00a0\u2007\u2009\u202f]/g, " ")
    .replace(/[^\x20-\x7e\u00a1-\u00ff]/g, (c) => (WIN_ANSI_EXTRA.includes(c) ? c : "?"));
}

/** A plain, printable A4 receipt with everything spec §23 lists. */
export async function renderReceiptPdf(r: ReceiptData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Receipt ${r.receiptNumber}`);
  pdf.setAuthor("TechVerse Global");
  const page = pdf.addPage([595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.08, 0.08, 0.1);
  const muted = rgb(0.4, 0.4, 0.45);
  const gold = rgb(0.65, 0.36, 0.04);
  let y = 780;
  const text = (s: string, x: number, size = 10, f = font, color = ink) =>
    page.drawText(toWinAnsi(s), { x, y, size, font: f, color });

  text("TechVerse Global", 50, 18, bold);
  text("RECEIPT", 450, 18, bold, gold);
  y -= 22;
  text("Projects & learning resources", 50, 10, font, muted);
  y -= 40;
  const row = (k: string, v: string) => {
    text(k, 50, 10, font, muted);
    text(v, 210, 10, bold);
    y -= 22;
  };
  row("Receipt number", r.receiptNumber);
  row("Issued", r.issuedAt.toLocaleString("en-GB", { timeZone: "Africa/Porto-Novo" }));
  row("Order", r.orderReference);
  if (r.transactionReference) row("Transaction", r.transactionReference);
  row("Received from", `${r.payer} (${r.payerEmail})`);
  y -= 10;
  page.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 0.6, color: muted });
  y -= 28;
  row("Item", r.item.length > 60 ? `${r.item.slice(0, 57)}…` : r.item);
  row("Code", r.itemCode);
  row(
    "Payment method",
    r.method === "MOBILE_MONEY"
      ? "Mobile Money"
      : r.method === "BANK_TRANSFER"
        ? "Bank transfer"
        : r.method,
  );
  if (r.payerReference) row("Payment reference", r.payerReference);
  if (r.verifiedAt)
    row("Verified", r.verifiedAt.toLocaleString("en-GB", { timeZone: "Africa/Porto-Novo" }));
  y -= 10;
  page.drawRectangle({ x: 50, y: y - 14, width: 495, height: 40, color: rgb(0.98, 0.93, 0.86) });
  text("Amount paid", 64, 12, bold);
  text(r.amount, 380, 16, bold, gold);
  y -= 80;
  text("Authorised by TechVerse Global after verification of the payment.", 50, 9, font, muted);
  y -= 14;
  text(
    "This receipt is generated automatically and linked to its source transaction.",
    50,
    9,
    font,
    muted,
  );
  return pdf.save();
}
