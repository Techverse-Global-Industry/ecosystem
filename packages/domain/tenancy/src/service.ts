/** Use cases for the tenancy domain. */
import { nextReference, type Db } from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import type { Actor } from "@techverse/platform-auth";
import {
  DomainError,
  MAX_MONTHS_PER_PAYMENT,
  nextPeriodStart,
  rentPeriod,
  type SubmitManualRentPaymentInput,
} from "./model.ts";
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
  if (
    !Number.isInteger(input.months) ||
    input.months < 1 ||
    input.months > MAX_MONTHS_PER_PAYMENT
  ) {
    throw new DomainError(
      "INVALID_MONTHS",
      `Choose between 1 and ${MAX_MONTHS_PER_PAYMENT} whole months.`,
    );
  }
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
    // One payment at a time: the next one starts where this one ends, once it's verified.
    const pending = await tx.rentPayment.count({
      where: {
        tenancyId: tenancy.id,
        status: { in: ["PENDING_VERIFICATION", "AWAITING_PROVIDER"] },
      },
    });
    if (pending)
      throw new DomainError(
        "PAYMENT_PENDING",
        "Your last payment is still being checked. You can pay again once it's verified.",
      );

    // Whole months only (D-050): the server sets the period and the amount, never the browser.
    const period = rentPeriod(nextPeriodStart(tenancy), input.months);
    const amount = tenancy.rentAmount.mul(input.months).toFixed(2);
    const iso = (d: Date) => d.toISOString().slice(0, 10);

    const reference = await nextReference(tx, "TGH-PAY");
    const payment = await tx.rentPayment.create({
      data: {
        reference,
        tenancyId: tenancy.id,
        periodStart: period.start,
        periodEnd: period.end,
        amount,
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
      after: { reference, amount, months: input.months, status: payment.status },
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
      period: { start: iso(period.start), end: iso(period.end) },
      submittedBy: { userId: actor.userId, label: actor.label },
      evidence: input.evidence,
    });

    return payment;
  });
}
