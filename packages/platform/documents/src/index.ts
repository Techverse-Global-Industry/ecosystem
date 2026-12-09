/**
 * @techverse/platform-documents — printable PDFs (receipts, unit QR posters).
 * This file is the ONLY public entry point of the package.
 */
export { renderReceiptPdf, type ReceiptPdf } from "./receipt.ts";
export { renderQrPosterPdf, type QrPoster } from "./qr-poster.ts";
export { toWinAnsi } from "./text.ts";
export { renderTableReportPdf, type TableReport } from "./table-report.ts";
