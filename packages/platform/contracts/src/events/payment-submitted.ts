import { z } from "zod";
import { ActorRef, FileRef, Money } from "./common.ts";
import { Rate } from "./exchange-rate-set.ts";

/**
 * payment.submitted v1 — a payment was recorded in a source app (TG Housing
 * rent or TechVerse project sale) and needs verification in TG Management.
 */
export const PaymentSubmittedV1 = z.object({
  paymentId: z.uuid(),
  paymentReference: z.string().min(1),
  sourceSystem: z.enum(["HOUSING", "TECHVERSE"]),
  kind: z.enum(["RENT", "PROJECT_SALE"]),
  money: Money,
  paidAt: z.iso.datetime(),
  method: z.enum(["MOBILE_MONEY", "BANK_TRANSFER", "CASH", "PROVIDER"]),
  payerReference: z.string().nullable(),
  payer: z.object({
    userId: z.uuid(),
    displayName: z.string().min(1),
    phone: z.string().nullable(),
    email: z.string().nullable(),
  }),
  property: z
    .object({ propertyId: z.uuid(), unitId: z.uuid().nullable(), label: z.string().min(1) })
    .nullable(),
  period: z.object({ start: z.iso.date(), end: z.iso.date() }).nullable(),
  submittedBy: ActorRef,
  evidence: z.array(FileRef),
  /**
   * Added later, optional so v1 stays compatible: the payer sent another currency
   * (e.g. naira). `money` is still the FCFA amount owed; this is what was sent (D-071).
   */
  foreign: z.object({ money: Money, rate: Rate }).nullable().optional(),
});
export type PaymentSubmittedV1 = z.infer<typeof PaymentSubmittedV1>;
