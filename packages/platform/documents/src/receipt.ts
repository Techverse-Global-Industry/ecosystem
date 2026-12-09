import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { toWinAnsi } from "./text.ts";

export interface ReceiptPdf {
  issuer: string; // e.g. "TG Housing"
  subtitle: string; // e.g. "Rent receipt"
  receiptNumber: string;
  /** Label/value rows in order (spec §23: transaction, payer, property/unit, period, method/reference…). */
  rows: [string, string][];
  amount: string;
  accent?: [number, number, number];
  footer?: string[];
}

/** A plain, printable A4 receipt. */
export async function renderReceiptPdf(r: ReceiptPdf): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Receipt ${r.receiptNumber}`);
  pdf.setAuthor(r.issuer);
  const page = pdf.addPage([595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.08, 0.08, 0.1);
  const muted = rgb(0.4, 0.4, 0.45);
  const accent = rgb(...(r.accent ?? [0.65, 0.36, 0.04]));
  let y = 780;
  const text = (s: string, x: number, size = 10, f = font, color = ink) =>
    page.drawText(toWinAnsi(s), { x, y, size, font: f, color });

  text(r.issuer, 50, 18, bold);
  text("RECEIPT", 450, 18, bold, accent);
  y -= 22;
  text(r.subtitle, 50, 10, font, muted);
  y -= 40;
  text("Receipt number", 50, 10, font, muted);
  text(r.receiptNumber, 210, 10, bold);
  y -= 22;
  for (const [k, v] of r.rows) {
    text(k, 50, 10, font, muted);
    text(v.length > 62 ? `${v.slice(0, 59)}…` : v, 210, 10, bold);
    y -= 22;
  }
  y -= 10;
  page.drawRectangle({
    x: 50,
    y: y - 14,
    width: 495,
    height: 40,
    color: rgb(accent.red * 0.12 + 0.88, accent.green * 0.12 + 0.88, accent.blue * 0.12 + 0.88),
  });
  text("Amount paid", 64, 12, bold);
  text(r.amount, 380, 16, bold, accent);
  y -= 80;
  for (const line of r.footer ?? [
    `Authorised by ${r.issuer} after verification of the payment.`,
    "This receipt is generated automatically and linked to its source transaction.",
  ]) {
    text(line, 50, 9, font, muted);
    y -= 14;
  }
  return pdf.save();
}
