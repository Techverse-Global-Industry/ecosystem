/** Use cases for the ledger domain. */
import { nextReference, type Db, type Tx } from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import { ensure, systemActor, type Actor } from "@techverse/platform-auth";
import type {
  DeliveredEvent,
  PaymentSubmittedV1,
  ReceiptIssuedV1,
} from "@techverse/platform-contracts";
import { enqueue, type Consumer } from "@techverse/platform-outbox";
import { canVerifyTransaction, canViewLedger, isOwnSubmission } from "./policies.ts";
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
      foreignAmount: p.foreign?.money.amount ?? null,
      foreignCurrency: p.foreign?.money.currency ?? null,
      exchangeRate: p.foreign?.rate ?? null,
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

// ----------------------------------------------------------------- verification (spec §22)

export class LedgerError extends Error {
  constructor(
    readonly code: "NOT_FOUND" | "WRONG_STATE" | "INVALID_INPUT" | "SELF_DECISION",
    message: string,
  ) {
    super(message);
    this.name = "LedgerError";
  }
}

/** Pending transactions, oldest first, with their evidence. */
export async function listVerificationQueue(db: Db, actor: Actor) {
  ensure(canVerifyTransaction(actor));
  return db.transaction.findMany({
    where: { status: "PENDING_VERIFICATION" },
    orderBy: [{ occurredAt: "asc" }, { reference: "asc" }],
    include: {
      businessEntity: true,
      category: true,
      customerRef: true,
      propertyRef: true,
      evidence: true,
    },
  });
}

export async function listRecentDecisions(db: Db, actor: Actor, take = 10) {
  ensure(canViewLedger(actor));
  return db.transaction.findMany({
    where: { status: { in: ["VERIFIED", "REJECTED"] } },
    orderBy: { verifiedAt: "desc" },
    take,
    include: { businessEntity: true, category: true, customerRef: true, receiptRefs: true },
  });
}

/**
 * Verify a pending transaction. Locks the money fields (DB trigger), audits
 * before/after, and — for payments from TG Housing or TechVerse — emits
 * `payment.verified` so the source app issues the receipt (D-009).
 */
export async function verifyTransaction(db: Db, actor: Actor, transactionId: string) {
  ensure(canVerifyTransaction(actor));
  const admin = actor as Extract<Actor, { kind: "user" }>;
  return db.$transaction(async (tx) => {
    const before = await tx.transaction.findUnique({ where: { id: transactionId } });
    if (!before) throw new LedgerError("NOT_FOUND", "Transaction not found.");
    if (before.status !== "PENDING_VERIFICATION")
      throw new LedgerError(
        "WRONG_STATE",
        `This transaction is already ${before.status.toLowerCase().replace(/_/g, " ")}.`,
      );
    if (isOwnSubmission(actor, before))
      throw new LedgerError(
        "SELF_DECISION",
        "You recorded this transaction, so another admin must verify or reject it.",
      );
    const now = new Date();
    const after = await tx.transaction.update({
      where: { id: before.id, status: "PENDING_VERIFICATION" },
      data: { status: "VERIFIED", verifiedById: admin.userId, verifiedAt: now },
    });
    await writeAudit(tx, {
      app: "MANAGEMENT",
      actor,
      action: "transaction.verified",
      targetType: "Transaction",
      targetId: after.id,
      before: { status: before.status },
      after: { status: after.status, verifiedAt: now },
    });
    // A verified adjustment supersedes the record it corrects; the original is never edited (spec §14, §21).
    if (after.adjustsId) {
      const original = await tx.transaction.update({
        where: { id: after.adjustsId, status: "VERIFIED" },
        data: { status: "ADJUSTED" },
      });
      await writeAudit(tx, {
        app: "MANAGEMENT",
        actor,
        action: "transaction.superseded",
        targetType: "Transaction",
        targetId: original.id,
        before: { status: "VERIFIED" },
        after: { status: "ADJUSTED", by: after.reference },
      });
    }
    // Income entered directly in TG Management gets its own receipt (D-009); source apps issue theirs.
    if (before.sourceSystem === "MANAGEMENT" && after.direction === "INCOME" && !after.adjustsId) {
      const receipt = await tx.receiptReference.create({
        data: {
          transactionId: after.id,
          receiptNumber: await nextReference(tx, "TGM-RCT", now),
          issuedBy: "MANAGEMENT",
          issuedAt: now,
        },
      });
      await writeAudit(tx, {
        app: "MANAGEMENT",
        actor,
        action: "receipt.issued",
        targetType: "Transaction",
        targetId: after.id,
        after: { receiptNumber: receipt.receiptNumber },
      });
    }
    if (before.sourceSystem !== "MANAGEMENT" && before.sourceRecordId) {
      await enqueue(tx, {
        type: "payment.verified",
        version: 1,
        sourceApp: "MANAGEMENT",
        idempotencyKey: `payment.verified:${before.sourceRecordId}`,
        payload: {
          paymentId: before.sourceRecordId,
          sourceSystem: before.sourceSystem,
          transactionId: after.id,
          transactionReference: after.reference,
          verifiedBy: { userId: admin.userId, label: admin.label },
          verifiedAt: now.toISOString(),
        },
      });
    }
    return after;
  });
}

/** Reject with a reason (shown to the payer and kept in the audit trail, spec §39). */
export async function rejectTransaction(
  db: Db,
  actor: Actor,
  transactionId: string,
  reason: string,
) {
  ensure(canVerifyTransaction(actor));
  const admin = actor as Extract<Actor, { kind: "user" }>;
  const why = reason.trim();
  if (why.length < 5 || why.length > 500)
    throw new LedgerError("INVALID_INPUT", "Give a reason (5–500 characters).");
  return db.$transaction(async (tx) => {
    const before = await tx.transaction.findUnique({ where: { id: transactionId } });
    if (!before) throw new LedgerError("NOT_FOUND", "Transaction not found.");
    if (before.status !== "PENDING_VERIFICATION")
      throw new LedgerError(
        "WRONG_STATE",
        `This transaction is already ${before.status.toLowerCase().replace(/_/g, " ")}.`,
      );
    if (isOwnSubmission(actor, before))
      throw new LedgerError(
        "SELF_DECISION",
        "You recorded this transaction, so another admin must verify or reject it.",
      );
    const now = new Date();
    const after = await tx.transaction.update({
      where: { id: before.id, status: "PENDING_VERIFICATION" },
      data: {
        status: "REJECTED",
        verifiedById: admin.userId,
        verifiedAt: now,
        rejectionReason: why,
      },
    });
    await writeAudit(tx, {
      app: "MANAGEMENT",
      actor,
      action: "transaction.rejected",
      targetType: "Transaction",
      targetId: after.id,
      before: { status: before.status },
      after: { status: after.status },
      reason: why,
    });
    if (before.sourceSystem !== "MANAGEMENT" && before.sourceRecordId) {
      await enqueue(tx, {
        type: "payment.rejected",
        version: 1,
        sourceApp: "MANAGEMENT",
        idempotencyKey: `payment.rejected:${before.sourceRecordId}`,
        payload: {
          paymentId: before.sourceRecordId,
          sourceSystem: before.sourceSystem,
          transactionId: after.id,
          rejectedBy: { userId: admin.userId, label: admin.label },
          rejectedAt: now.toISOString(),
          reason: why,
        },
      });
    }
    return after;
  });
}

/** receipt.issued → link the source app's receipt to the transaction (spec §23). Idempotent. */
export const receiptLinksConsumer: Consumer = {
  name: "ledger.receipt-links",
  handles: ["receipt.issued"],
  async handle(tx, event: DeliveredEvent) {
    const p = event.payload as ReceiptIssuedV1;
    await tx.receiptReference.upsert({
      where: { receiptNumber: p.receiptNumber },
      create: {
        transactionId: p.transactionId,
        receiptNumber: p.receiptNumber,
        issuedBy: p.sourceSystem,
        sourceReceiptId: p.receiptId,
        storageKey: p.storageKey,
        issuedAt: new Date(p.issuedAt),
      },
      update: {},
    });
  },
};
