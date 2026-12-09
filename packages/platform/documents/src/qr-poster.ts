import QRCode from "qrcode";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { toWinAnsi } from "./text.ts";

export interface QrPoster {
  url: string;
  title: string; // property
  unit: string; // e.g. "Room 2"
  reference: string; // unit code
  brand: string;
}

/** Printable A4 poster with the unit's onboarding QR code (spec §13). */
export async function renderQrPosterPdf(p: QrPoster): Promise<Uint8Array> {
  const png = await QRCode.toBuffer(p.url, { errorCorrectionLevel: "M", margin: 1, width: 900 });
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${p.brand} — ${p.unit}`);
  const page = pdf.addPage([595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const blue = rgb(0.035, 0.035, 0.52);
  const center = (s: string, y: number, size: number, f = font, color = rgb(0.08, 0.08, 0.1)) => {
    const t = toWinAnsi(s);
    page.drawText(t, { x: (595.28 - f.widthOfTextAtSize(t, size)) / 2, y, size, font: f, color });
  };
  page.drawRectangle({ x: 0, y: 760, width: 595.28, height: 81.89, color: blue });
  center(p.brand, 790, 26, bold, rgb(1, 1, 1));
  center("Welcome! Scan to set up your tenant account", 700, 18, bold);
  center(`${p.title} · ${p.unit}`, 674, 13);
  const img = await pdf.embedPng(png);
  const size = 340;
  page.drawImage(img, { x: (595.28 - size) / 2, y: 300, width: size, height: size });
  center(
    "1. Scan with your phone camera   2. Create your account   3. Submit your details",
    250,
    11,
  );
  center(
    "TG Housing verifies your details before your tenancy is linked.",
    230,
    10,
    font,
    rgb(0.4, 0.4, 0.45),
  );
  center(`Unit reference: ${p.reference}`, 120, 11, bold);
  center(p.url, 100, 8, font, rgb(0.4, 0.4, 0.45));
  return pdf.save();
}
