/** Publishes contract events for the tenancy domain through the outbox. */
import type { Tx } from "@techverse/platform-db";
import { enqueue } from "@techverse/platform-outbox";
import type { PaymentSubmittedV1 } from "@techverse/platform-contracts";

export function publishPaymentSubmitted(tx: Tx, payload: PaymentSubmittedV1) {
  return enqueue(tx, {
    type: "payment.submitted",
    version: 1,
    sourceApp: "HOUSING",
    idempotencyKey: `payment.submitted:${payload.paymentId}`,
    payload,
  });
}
