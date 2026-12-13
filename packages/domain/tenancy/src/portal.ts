/** Tenant portal reads and rent-payment results (spec §12, §14, §22–§23). */
import { nextReference, type Db, type Tx } from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import { ensure, systemActor, type Actor } from "@techverse/platform-auth";
import type {
  DeliveredEvent,
  PaymentRejectedV1,
  PaymentVerifiedV1,
} from "@techverse/platform-contracts";
import { enqueue, type Consumer } from "@techverse/platform-outbox";
import { notify } from "@techverse/platform-notifications";
import { nextDueDateAfter } from "./model.ts";
import { canManageTenants, canViewTenancy } from "./policies.ts";

/** Everything the signed-in tenant may see — and nothing about anyone else. */
export async function getTenantDashboard(db: Db, actor: Actor) {
  if (actor.kind !== "user") return null;
  const tenant = await db.tenant.findUnique({
    where: { userId: actor.userId },
    include: {
      tenancies: {
        orderBy: { startDate: "desc" },
        include: {
          unit: { include: { property: { select: { title: true, area: true, city: true } } } },
          payments: { orderBy: { createdAt: "desc" }, take: 12, include: { receipt: true } },
          documents: { orderBy: { createdAt: "desc" } },
        },
      },
    },
  });
  if (!tenant) return null;
  const active = tenant.tenancies.find((t) => t.status === "ACTIVE") ?? null;
  if (active) ensure(canViewTenancy(actor, { tenantUserId: tenant.userId }));
  const notifications = await db.notification.findMany({
    where: { recipientUserId: actor.userId, app: "HOUSING", channel: "IN_APP" },
    orderBy: { createdAt: "desc" },
    take: 6,
  });
  return { tenant, active, tenancies: tenant.tenancies, notifications };
}

/** Receipt + payment details for the PDF; tenant (own) or housing admin only. */
export async function getRentReceipt(db: Db, actor: Actor, receiptNumber: string) {
  const r = await db.housingReceipt.findUnique({
    where: { receiptNumber },
    include: {
      payment: {
        include: { tenancy: { include: { tenant: true, unit: { include: { property: true } } } } },
      },
    },
  });
  if (!r || !canViewTenancy(actor, { tenantUserId: r.payment.tenancy.tenant.userId })) return null;
  return r;
}

export async function authorizeEvidenceForTenantOrAdmin(db: Db, actor: Actor, storageKey: string) {
  const ev = await db.paymentEvidence.findUnique({
    where: { storageKey },
    include: { payment: { include: { tenancy: { include: { tenant: true } } } } },
  });
  if (!ev || !canViewTenancy(actor, { tenantUserId: ev.payment.tenancy.tenant.userId }))
    return null;
  return ev;
}

export async function listTenanciesForAdmin(db: Db, actor: Actor) {
  ensure(canManageTenants(actor));
  return db.tenancy.findMany({
    orderBy: [{ status: "asc" }, { nextDueDate: "asc" }],
    include: {
      tenant: true,
      unit: { include: { property: { select: { title: true } } } },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
}

/** payment.verified (HOUSING) → payment verified, receipt issued, next due date moved on, tenant notified. Idempotent. */
export async function applyRentPaymentVerified(tx: Tx, p: PaymentVerifiedV1) {
  const pay = await tx.rentPayment.findUnique({
    where: { id: p.paymentId },
    include: { tenancy: { include: { tenant: true, unit: true } } },
  });
  if (!pay) throw new Error(`Unknown rent payment ${p.paymentId}`);
  if (pay.status === "VERIFIED") return;
  if (pay.status !== "PENDING_VERIFICATION")
    throw new Error(`Rent payment ${p.paymentId} is ${pay.status}`);
  const at = new Date(p.verifiedAt);
  await tx.rentPayment.update({
    where: { id: pay.id },
    data: { status: "VERIFIED", verifiedById: p.verifiedBy.userId, verifiedAt: at },
  });
  const receipt = await tx.housingReceipt.create({
    data: {
      receiptNumber: await nextReference(tx, "TGH-RCT", at),
      transactionReference: p.transactionReference,
      paymentId: pay.id,
      issuedAt: at,
    },
  });
  const t = pay.tenancy;
  const next = nextDueDateAfter(pay.periodEnd, t.dueDay);
  if (!t.nextDueDate || next > t.nextDueDate)
    await tx.tenancy.update({ where: { id: t.id }, data: { nextDueDate: next } });
  await writeAudit(tx, {
    app: "HOUSING",
    actor: systemActor(`verified by ${p.verifiedBy.label}`),
    action: "rent_payment.verified",
    targetType: "RentPayment",
    targetId: pay.id,
    before: { status: pay.status },
    after: {
      status: "VERIFIED",
      receipt: receipt.receiptNumber,
      transaction: p.transactionReference,
    },
  });
  await enqueue(tx, {
    type: "receipt.issued",
    version: 1,
    sourceApp: "HOUSING",
    idempotencyKey: `receipt.issued:${receipt.id}`,
    payload: {
      receiptId: receipt.id,
      receiptNumber: receipt.receiptNumber,
      sourceSystem: "HOUSING",
      paymentId: pay.id,
      transactionId: p.transactionId,
      storageKey: null,
      issuedAt: at.toISOString(),
    },
  });
  await notify(tx, {
    app: "HOUSING",
    recipientUserId: t.tenant.userId,
    channel: "IN_APP",
    type: "rent.payment.verified",
    title: "Rent payment confirmed",
    body: `Thank you. Receipt ${receipt.receiptNumber} is ready to download.`,
    fr: {
      title: "Paiement du loyer confirmé",
      body: `Merci. Le reçu ${receipt.receiptNumber} est prêt à télécharger.`,
    },
    related: { type: "RentPayment", id: pay.id },
  });
}

export async function applyRentPaymentRejected(tx: Tx, p: PaymentRejectedV1) {
  const pay = await tx.rentPayment.findUnique({
    where: { id: p.paymentId },
    include: { tenancy: { include: { tenant: true } } },
  });
  if (!pay) throw new Error(`Unknown rent payment ${p.paymentId}`);
  if (pay.status === "REJECTED") return;
  if (pay.status !== "PENDING_VERIFICATION")
    throw new Error(`Rent payment ${p.paymentId} is ${pay.status}`);
  await tx.rentPayment.update({
    where: { id: pay.id },
    data: {
      status: "REJECTED",
      verifiedById: p.rejectedBy.userId,
      verifiedAt: new Date(p.rejectedAt),
      rejectionReason: p.reason,
    },
  });
  await writeAudit(tx, {
    app: "HOUSING",
    actor: systemActor(`rejected by ${p.rejectedBy.label}`),
    action: "rent_payment.rejected",
    targetType: "RentPayment",
    targetId: pay.id,
    before: { status: pay.status },
    after: { status: "REJECTED" },
    reason: p.reason,
  });
  await notify(tx, {
    app: "HOUSING",
    recipientUserId: pay.tenancy.tenant.userId,
    channel: "IN_APP",
    type: "rent.payment.rejected",
    title: "Payment not confirmed",
    body: `${p.reason}. Please check and submit again.`,
    fr: { title: "Paiement non confirmé", body: `${p.reason}. Vérifiez et renvoyez-le.` },
    related: { type: "RentPayment", id: pay.id },
  });
}

export const rentPaymentResultsConsumer: Consumer = {
  name: "tenancy.payment-results",
  handles: ["payment.verified", "payment.rejected"],
  async handle(tx, event: DeliveredEvent) {
    const payload = event.payload as PaymentVerifiedV1 | PaymentRejectedV1;
    if (payload.sourceSystem !== "HOUSING") return;
    if (event.type === "payment.verified")
      await applyRentPaymentVerified(tx, payload as PaymentVerifiedV1);
    else await applyRentPaymentRejected(tx, payload as PaymentRejectedV1);
  },
};
