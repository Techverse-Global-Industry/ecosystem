import type { DbOrTx } from "./client.ts";

/** Sequences created by the `roles_and_audit` migration. */
export const REFERENCE_SEQUENCES = {
  "TV-ORD": "techverse.order_ref_seq",
  "TV-RCT": "techverse.receipt_ref_seq",
  "TGH-PAY": "housing.payment_ref_seq",
  "TGH-RCT": "housing.receipt_ref_seq",
  "TGH-REQ": "housing.request_ref_seq",
  "TGM-TXN": "management.transaction_ref_seq",
  "TGM-RCT": "management.receipt_ref_seq",
} as const;
export type ReferencePrefix = keyof typeof REFERENCE_SEQUENCES;

/** Human-facing reference like `TGM-TXN-2026-000812` (unique, not gap-free). */
export async function nextReference(
  db: DbOrTx,
  prefix: ReferencePrefix,
  at: Date = new Date(),
): Promise<string> {
  const seq = REFERENCE_SEQUENCES[prefix];
  const rows = await db.$queryRawUnsafe<{ n: bigint }[]>(`SELECT nextval('${seq}') AS n`);
  const n = rows[0]?.n ?? 0n;
  return `${prefix}-${at.getUTCFullYear()}-${n.toString().padStart(6, "0")}`;
}
