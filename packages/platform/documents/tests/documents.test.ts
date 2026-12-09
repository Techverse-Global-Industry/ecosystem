import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { renderQrPosterPdf, renderReceiptPdf, toWinAnsi } from "../src/index.ts";

describe("documents", () => {
  it("normalises French number spacing and unencodable characters", () => {
    expect(toWinAnsi("15 000 FCFA — Cadjèhoun ✓")).toBe("15 000 FCFA — Cadjèhoun ?");
  });
  it("renders a one-page receipt PDF even with unusual characters", async () => {
    const bytes = await renderReceiptPdf({
      issuer: "TG Housing",
      subtitle: "Rent receipt",
      receiptNumber: "TGH-RCT-2026-000001",
      rows: [
        ["Tenant", "Mawuli Kpadonou 🏠"],
        ["Period", "1–31 Dec 2026"],
      ],
      amount: "60 000 FCFA",
    });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
  });
  it("renders a QR poster", async () => {
    const bytes = await renderQrPosterPdf({
      url: "https://housing.example/onboard/abc",
      title: "TG Mini Service Apartment",
      unit: "Room 3",
      reference: "MSA-R3",
      brand: "TG Housing",
    });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  });
});
