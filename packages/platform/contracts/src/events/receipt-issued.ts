import { z } from "zod";

/** receipt.issued v1 — a source app issued a receipt; TG Management links it to the transaction. */
export const ReceiptIssuedV1 = z.object({
  receiptId: z.uuid(),
  receiptNumber: z.string().min(1),
  sourceSystem: z.enum(["HOUSING", "TECHVERSE"]),
  paymentId: z.uuid(),
  transactionId: z.uuid(),
  storageKey: z.string().nullable(),
  issuedAt: z.iso.datetime(),
});
export type ReceiptIssuedV1 = z.infer<typeof ReceiptIssuedV1>;
