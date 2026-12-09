/** Publishes the marketplace's contract events through the outbox (same transaction as the change). */
import type { Tx } from "@techverse/platform-db";
import { enqueue } from "@techverse/platform-outbox";
import type {
  PaymentSubmittedV1,
  ProjectPurchasedV1,
  ReceiptIssuedV1,
} from "@techverse/platform-contracts";

export const publishPaymentSubmitted = (tx: Tx, payload: PaymentSubmittedV1) =>
  enqueue(tx, {
    type: "payment.submitted",
    version: 1,
    sourceApp: "TECHVERSE",
    idempotencyKey: `payment.submitted:${payload.paymentId}`,
    payload,
  });

export const publishProjectPurchased = (tx: Tx, payload: ProjectPurchasedV1) =>
  enqueue(tx, {
    type: "project.purchased",
    version: 1,
    sourceApp: "TECHVERSE",
    idempotencyKey: `project.purchased:${payload.orderId}`,
    payload,
  });

export const publishReceiptIssued = (tx: Tx, payload: ReceiptIssuedV1) =>
  enqueue(tx, {
    type: "receipt.issued",
    version: 1,
    sourceApp: "TECHVERSE",
    idempotencyKey: `receipt.issued:${payload.receiptId}`,
    payload,
  });
