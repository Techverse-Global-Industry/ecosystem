/** Use cases for the ledger domain. */
import { nextReference, type Tx } from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import { systemActor } from "@techverse/platform-auth";
import type { DeliveredEvent, PaymentSubmittedV1 } from "@techverse/platform-contracts";
import type { Consumer } from "@techverse/platform-outbox";
import { BUSINESS_FOR_SOURCE, CATEGORY_FOR_KIND } from "./model.ts";
import { getBusinessByCode, getCategoryBySlug } from "./repository.ts";

/**
 * A payment submitted in TG Housing or TechVerse becomes a TG Management
 * transaction in Pending Verification (spec §22). Idempotent: the unique
 * (sourceSystem, sourceRecordId) and sourceEventId constraints back up the
 * outbox inbox check.
 */
export async function recordIncomingPayment(tx: Tx, eventId: string, p: PaymentSubmittedV1) {
  const existing = await tx.transaction.findUnique({
    where: {
      sourceSystem_sourceRecordId: { sourceSystem: p.sourceSystem, sourceRecordId: p.paymentId },
    },
  });
  if (existing) return existing;

  const business = await getBusinessByCode(tx, BUSINESS_FOR_SOURCE[p.sourceSystem]);
  const category = await getCategoryBySlug(tx, CATEGORY_FOR_KIND[p.kind]);

  const customer = await tx.customerReference.upsert({
    where: { identityUserId: p.payer.userId },
    create: {
      identityUserId: p.payer.userId,
      displayName: p.payer.displayName,
      phone: p.payer.phone,
      email: p.payer.email,
    },
    update: { displayName: p.payer.displayName },
  });

  let propertyRef = null;
  if (p.property) {
    const where = { housingPropertyId: p.property.propertyId, housingUnitId: p.property.unitId };
    propertyRef =
      (await tx.propertyReference.findFirst({ where })) ??
      (await tx.propertyReference.create({
        data: { ...where, businessEntityId: business.id, label: p.property.label },
      }));
  }

  const transaction = await tx.transaction.create({
    data: {
      reference: await nextReference(tx, "TGM-TXN"),
      businessEntityId: business.id,
      categoryId: category.id,
      direction: "INCOME",
      amount: p.money.amount,
      currency: p.money.currency,
      occurredAt: new Date(p.paidAt),
      propertyRefId: propertyRef?.id ?? null,
      customerRefId: customer.id,
      paymentMethod: p.method,
      paymentReference: p.payerReference,
      status: "PENDING_VERIFICATION",
      sourceSystem: p.sourceSystem,
      sourceRecordId: p.paymentId,
      sourceEventId: eventId,
      submittedByLabel: p.submittedBy.label,
      notes: p.period
        ? `Period ${p.period.start} → ${p.period.end} · source ref ${p.paymentReference}`
        : `Source ref ${p.paymentReference}`,
      evidence: {
        create: p.evidence.map((e) => ({
          storageKey: e.storageKey,
          contentType: e.contentType,
          sizeBytes: BigInt(e.sizeBytes),
          sourceSystem: p.sourceSystem,
          uploadedByLabel: p.submittedBy.label,
        })),
      },
    },
  });

  await writeAudit(tx, {
    app: "MANAGEMENT",
    actor: systemActor(`sync:${p.sourceSystem.toLowerCase()}`),
    action: "transaction.received",
    targetType: "Transaction",
    targetId: transaction.id,
    after: {
      reference: transaction.reference,
      status: transaction.status,
      sourceRecordId: p.paymentId,
    },
  });
  return transaction;
}

/** Outbox consumer: payment.submitted → Pending Verification transaction. */
export const incomingPaymentsConsumer: Consumer = {
  name: "ledger.incoming-payments",
  handles: ["payment.submitted"],
  async handle(tx, event: DeliveredEvent) {
    if (event.type !== "payment.submitted") return;
    await recordIncomingPayment(tx, event.id, event.payload as PaymentSubmittedV1);
  },
};
