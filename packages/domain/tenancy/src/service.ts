/** Use cases for the tenancy domain. */
import { nextReference, type Db } from "@techverse/platform-db";
import type { ExchangeRateSetV1 } from "@techverse/platform-contracts";
import type { Consumer } from "@techverse/platform-outbox";
import { writeAudit } from "@techverse/platform-audit";
import { convertUp, coversAmount } from "@techverse/platform-payments";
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

    // Naira (D-071): rent stays in FCFA; the naira sent must cover it at today's rate.
    let foreign: { amount: string; rate: string } | null = null;
    if (input.currency === "NGN") {
      const fx = await tx.housingExchangeRate.findUnique({
        where: { base_quote: { base: tenancy.currency, quote: "NGN" } },
      });
      if (!fx)
        throw new DomainError("NAIRA_UNAVAILABLE", "Naira payments aren’t available right now.");
      const rate = fx.rate.toFixed(6);
      const paid = (input.paidAmount ?? "").trim();
      if (!/^\d{1,16}(\.\d{1,2})?$/.test(paid) || !coversAmount(paid, amount, rate))
        throw new DomainError(
          "AMOUNT_MISMATCH",
          `At today’s rate, send at least ₦${convertUp(amount, rate)}.`,
          { naira: convertUp(amount, rate) },
        );
      foreign = { amount: paid, rate };
    }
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
        paidCurrency: foreign ? "NGN" : null,
        paidAmount: foreign?.amount ?? null,
        exchangeRate: foreign?.rate ?? null,
        paidAt: input.paidAt,
        method: foreign ? "BANK_TRANSFER" : input.method,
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
      after: {
        reference,
        amount,
        months: input.months,
        status: payment.status,
        ...(foreign && { paid: `${foreign.amount} NGN`, rate: foreign.rate }),
      },
    });

    await publishPaymentSubmitted(tx, {
      paymentId: payment.id,
      paymentReference: reference,
      sourceSystem: "HOUSING",
      kind: "RENT",
      money: { amount: payment.amount.toFixed(2), currency: payment.currency },
      paidAt: payment.paidAt.toISOString(),
      method: payment.method,
      payerReference: input.payerReference,
      foreign: foreign
        ? {
            money: { amount: Number(foreign.amount).toFixed(2), currency: "NGN" },
            rate: foreign.rate,
          }
        : null,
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

/** The current naira rate for rent, or null when TG Management hasn't set one (D-071). */
export async function housingNairaRate(db: Db) {
  const fx = await db.housingExchangeRate.findUnique({
    where: { base_quote: { base: "XOF", quote: "NGN" } },
  });
  return fx ? { rate: fx.rate.toFixed(6), effectiveAt: fx.effectiveAt } : null;
}

/** Outbox consumer: exchange-rate.set → TG Housing's copy of the current rate. */
export const housingRateConsumer: Consumer = {
  name: "tenancy.exchange-rate",
  handles: ["exchange-rate.set"],
  async handle(tx, event) {
    if (event.type !== "exchange-rate.set") return;
    const p = event.payload as ExchangeRateSetV1;
    const at = new Date(p.effectiveAt);
    const key = { base_quote: { base: p.base, quote: p.quote } };
    const current = await tx.housingExchangeRate.findUnique({ where: key });
    if (current && current.effectiveAt >= at) return; // an older rate arriving late
    await tx.housingExchangeRate.upsert({
      where: key,
      create: {
        base: p.base,
        quote: p.quote,
        rate: p.rate,
        effectiveAt: at,
        sourceEventId: event.id,
      },
      update: { rate: p.rate, effectiveAt: at, sourceEventId: event.id },
    });
  },
};
