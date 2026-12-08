/** Use cases for the tenancy domain. */
import { nextReference, type Db } from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import type { Actor } from "@techverse/platform-auth";
import { DomainError, type SubmitManualRentPaymentInput } from "./model.ts";
import { assertCanSubmitRentPayment } from "./policies.ts";
import { findTenancyForPayment } from "./repository.ts";
import { publishPaymentSubmitted } from "./events.ts";

const MAX_EVIDENCE_BYTES = 10 * 1024 * 1024;
const EVIDENCE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

/**
 * Tenant submits a manual (Mobile Money / transfer) rent payment with evidence.
 * Saves the payment, its evidence, an audit entry and a `payment.submitted`
 * outbox event in ONE transaction (spec §14, §22).
 */
export async function submitManualRentPayment(
  db: Db,
  actor: Actor,
  input: SubmitManualRentPaymentInput,
) {
  if (!/^\d{1,16}(\.\d{1,2})?$/.test(input.amount) || Number(input.amount) <= 0) {
    throw new DomainError(
      "INVALID_AMOUNT",
      "Amount must be a positive number with at most 2 decimals.",
    );
  }
  if (input.periodEnd < input.periodStart)
    throw new DomainError("INVALID_PERIOD", "Period end is before period start.");
  for (const e of input.evidence) {
    if (!EVIDENCE_TYPES.has(e.contentType))
      throw new DomainError("INVALID_EVIDENCE", "Evidence must be JPEG, PNG, WebP or PDF.");
    if (e.sizeBytes <= 0 || e.sizeBytes > MAX_EVIDENCE_BYTES)
      throw new DomainError("INVALID_EVIDENCE", "Evidence must be under 10 MB.");
  }

  return db.$transaction(async (tx) => {
    const tenancy = await findTenancyForPayment(tx, input.tenancyId);
    if (!tenancy) throw new DomainError("NOT_FOUND", "Tenancy not found.");
    assertCanSubmitRentPayment(actor, tenancy.tenant.userId);
    if (tenancy.status !== "ACTIVE")
      throw new DomainError(
        "TENANCY_NOT_ACTIVE",
        "Payments can only be submitted for an active tenancy.",
      );

    const reference = await nextReference(tx, "TGH-PAY");
    const payment = await tx.rentPayment.create({
      data: {
        reference,
        tenancyId: tenancy.id,
        periodStart: new Date(input.periodStart),
        periodEnd: new Date(input.periodEnd),
        amount: input.amount,
        currency: tenancy.currency,
        paidAt: input.paidAt,
        method: input.method,
        payerReference: input.payerReference,
        status: "PENDING_VERIFICATION",
        submittedById: actor.userId,
        evidence: {
          create: input.evidence.map((e) => ({
            ...e,
            sizeBytes: BigInt(e.sizeBytes),
            uploadedById: actor.userId,
          })),
        },
      },
    });

    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: "rent_payment.submitted",
      targetType: "RentPayment",
      targetId: payment.id,
      after: { reference, amount: input.amount, status: payment.status },
    });

    await publishPaymentSubmitted(tx, {
      paymentId: payment.id,
      paymentReference: reference,
      sourceSystem: "HOUSING",
      kind: "RENT",
      money: { amount: payment.amount.toFixed(2), currency: payment.currency },
      paidAt: payment.paidAt.toISOString(),
      method: input.method,
      payerReference: input.payerReference,
      payer: {
        userId: tenancy.tenant.userId,
        displayName: tenancy.tenant.fullName,
        phone: tenancy.tenant.phone,
        email: tenancy.tenant.email,
      },
      property: {
        propertyId: tenancy.unit.propertyId,
        unitId: tenancy.unitId,
        label: `${tenancy.unit.property.title} — ${tenancy.unit.name}`,
      },
      period: { start: input.periodStart, end: input.periodEnd },
      submittedBy: { userId: actor.userId, label: actor.label },
      evidence: input.evidence,
    });

    return payment;
  });
}
