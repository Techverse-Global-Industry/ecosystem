import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { toWinAnsi } from "./text.ts";

export interface TableReport {
  title: string;
  subtitle: string;
  /** Summary figures printed above the table. */
  summary: [string, string][];
  columns: { header: string; width: number; align?: "left" | "right" }[];
  rows: string[][];
  footer: string;
}

/** A landscape A4 report with a summary block and a paginated table. */
export async function renderTableReportPdf(r: TableReport): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(r.title);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.08, 0.08, 0.1);
  const muted = rgb(0.42, 0.42, 0.46);
  const W = 841.89;
  const H = 595.28;
  const M = 36;
  let page: PDFPage;
  let y = 0;
  let n = 0;
  const fit = (s: string, f: PDFFont, size: number, w: number) => {
    let t = toWinAnsi(s);
    while (t.length > 1 && f.widthOfTextAtSize(t, size) > w - 6) t = `${t.slice(0, -2)}…`;
    return t;
  };
  const header = () => {
    let x = M;
    for (const c of r.columns) {
      const t = fit(c.header, bold, 8, c.width);
      page.drawText(t, {
        x: c.align === "right" ? x + c.width - 6 - bold.widthOfTextAtSize(t, 8) : x,
        y,
        size: 8,
        font: bold,
        color: muted,
      });
      x += c.width;
    }
    y -= 6;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: muted });
    y -= 12;
  };
  const newPage = () => {
    page = pdf.addPage([W, H]);
    n += 1;
    y = H - M;
    page.drawText(toWinAnsi(`${r.title} · page ${n}`), {
      x: M,
      y: M - 16,
      size: 7,
      font,
      color: muted,
    });
    page.drawText(toWinAnsi(r.footer), {
      x: W - M - font.widthOfTextAtSize(toWinAnsi(r.footer), 7),
      y: M - 16,
      size: 7,
      font,
      color: muted,
    });
  };

  newPage();
  page!.drawText(toWinAnsi(r.title), { x: M, y, size: 16, font: bold, color: ink });
  y -= 18;
  page!.drawText(toWinAnsi(r.subtitle), { x: M, y, size: 9, font, color: muted });
  y -= 26;
  const colW = (W - 2 * M) / Math.max(1, r.summary.length);
  r.summary.forEach(([k, v], i) => {
    page.drawText(toWinAnsi(k), { x: M + i * colW, y, size: 8, font, color: muted });
    page.drawText(fit(v, bold, 12, colW), {
      x: M + i * colW,
      y: y - 16,
      size: 12,
      font: bold,
      color: ink,
    });
  });
  y -= 44;
  header();
  for (const row of r.rows) {
    if (y < M + 12) {
      newPage();
      header();
    }
    let x = M;
    row.forEach((cell, i) => {
      const c = r.columns[i]!;
      const t = fit(cell, font, 8, c.width);
      page.drawText(t, {
        x: c.align === "right" ? x + c.width - 6 - font.widthOfTextAtSize(t, 8) : x,
        y,
        size: 8,
        font,
        color: ink,
      });
      x += c.width;
    });
    y -= 13;
  }
  if (r.rows.length === 0)
    page!.drawText("No records match these filters.", { x: M, y, size: 9, font, color: muted });
  return pdf.save();
}
