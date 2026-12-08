import { z } from "zod";
import { ActorRef } from "./common.ts";

/** payment.verified v1 — TG Management verified a payment; source app issues the receipt. */
export const PaymentVerifiedV1 = z.object({
  paymentId: z.uuid(),
  sourceSystem: z.enum(["HOUSING", "TECHVERSE"]),
  transactionId: z.uuid(),
  transactionReference: z.string().min(1),
  verifiedBy: ActorRef,
  verifiedAt: z.iso.datetime(),
});
export type PaymentVerifiedV1 = z.infer<typeof PaymentVerifiedV1>;

/** payment.rejected v1 — TG Management rejected a payment, with a reason. */
export const PaymentRejectedV1 = z.object({
  paymentId: z.uuid(),
  sourceSystem: z.enum(["HOUSING", "TECHVERSE"]),
  transactionId: z.uuid(),
  rejectedBy: ActorRef,
  rejectedAt: z.iso.datetime(),
  reason: z.string().min(1),
});
export type PaymentRejectedV1 = z.infer<typeof PaymentRejectedV1>;
