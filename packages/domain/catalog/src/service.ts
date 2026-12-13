/** Use cases for the Projects/Resources marketplace (spec §5, §29, §44 A). */
import { nextReference, type Db, type Tx } from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import { ensure, systemActor, type Actor } from "@techverse/platform-auth";
import type {
  DeliveredEvent,
  ExchangeRateSetV1,
  PaymentRejectedV1,
  PaymentVerifiedV1,
} from "@techverse/platform-contracts";
import { notify } from "@techverse/platform-notifications";
import { convertUp, coversAmount } from "@techverse/platform-payments";
import { z } from "zod";
import type { Consumer } from "@techverse/platform-outbox";
import {
  CatalogError,
  ProjectInput,
  SearchParams,
  SubmitPaymentInput,
  slugify,
  type SubmitPaymentInput as SubmitPaymentInputT,
} from "./model.ts";
import {
  canDownload,
  canManageCatalog,
  canPlaceOrder,
  canViewOrder,
  canViewProject,
} from "./policies.ts";
import { facets, findProjectBySlug, sameAmount, searchProjects } from "./repository.ts";
import {
  publishPaymentSubmitted,
  publishProjectPurchased,
  publishReceiptIssued,
} from "./events.ts";

const userId = (a: Actor) => (a.kind === "user" ? a.userId : null);

// ----------------------------------------------------------------- browsing

/** Search with every filter; unknown/invalid params are ignored, never errors. */
export async function searchCatalog(
  db: Db,
  actor: Actor,
  rawParams: Record<string, string | string[] | undefined>,
) {
  const flat = Object.fromEntries(
    Object.entries(rawParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  );
  const params = SearchParams.parse(flat);
  const [result, f] = await Promise.all([
    searchProjects(db, params, canManageCatalog(actor)),
    facets(db),
  ]);
  return { ...result, params, facets: f };
}

/** Project detail with what this viewer may do (buy, download, or neither). */
export async function getProjectForViewer(db: Db, actor: Actor, slug: string) {
  const project = await findProjectBySlug(db, slug);
  if (!project || !canViewProject(actor, project)) return null;
  const uid = userId(actor);
  const [entitlement, openOrder] = uid
    ? await Promise.all([
        db.entitlement.findUnique({
          where: { customerId_projectId: { customerId: uid, projectId: project.id } },
        }),
        db.order.findFirst({
          where: {
            customerId: uid,
            projectId: project.id,
            status: { in: ["PENDING_PAYMENT", "PENDING_VERIFICATION"] },
          },
          orderBy: { createdAt: "desc" },
        }),
      ])
    : [null, null];
  const owned = canDownload(actor, entitlement);
  return {
    project,
    owned,
    openOrder,
    related: project.related.map((r) => r.to).filter((p) => canViewProject(actor, p)),
    canBuy: project.status === "AVAILABLE" && !owned,
  };
}

// ----------------------------------------------------------------- buying

/** Start (or resume) an order. Price is snapshotted on the order. */
export async function startOrder(db: Db, actor: Actor, projectId: string) {
  ensure(canPlaceOrder(actor), "Sign in with a student/customer account to buy resources.");
  const customerId = userId(actor)!;
  return db.$transaction(async (tx) => {
    const project = await tx.project.findUnique({ where: { id: projectId } });
    if (!project) throw new CatalogError("NOT_FOUND", "This resource doesn’t exist.");
    if (project.status !== "AVAILABLE")
      throw new CatalogError("NOT_AVAILABLE", "This resource isn’t available to buy right now.");
    const owned = await tx.entitlement.findUnique({
      where: { customerId_projectId: { customerId, projectId } },
    });
    if (owned && !owned.revokedAt)
      throw new CatalogError("ALREADY_OWNED", "You already have access to this resource.");
    const open = await tx.order.findFirst({
      where: { customerId, projectId, status: { in: ["PENDING_PAYMENT", "PENDING_VERIFICATION"] } },
    });
    if (open) return open;
    const order = await tx.order.create({
      data: {
        reference: await nextReference(tx, "TV-ORD"),
        customerId,
        projectId,
        amount: project.price,
        currency: project.currency,
        status: "PENDING_PAYMENT",
      },
    });
    await writeAudit(tx, {
      app: "TECHVERSE",
      actor,
      action: "order.created",
      targetType: "Order",
      targetId: order.id,
      after: { reference: order.reference, amount: order.amount.toFixed(2) },
    });
    return order;
  });
}

export async function getOrderForCustomer(db: Db, actor: Actor, reference: string) {
  const order = await db.order.findUnique({
    where: { reference },
    include: {
      project: { select: { id: true, slug: true, title: true, code: true } },
      payments: { orderBy: { createdAt: "desc" } },
      receipt: true,
      entitlement: true,
    },
  });
  if (!order || !canViewOrder(actor, order)) return null;
  return order;
}

/**
 * Manual Mobile Money / transfer payment. Evidence is attached, never treated as
 * proof (spec §5): the order waits for verification in TG Management.
 * Saves the payment, audit entry and `payment.submitted` in one transaction.
 */
export async function submitOrderPayment(db: Db, actor: Actor, raw: SubmitPaymentInputT) {
  const input = SubmitPaymentInput.parse(raw);
  ensure(canPlaceOrder(actor));
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: input.orderId },
      include: { project: true, customer: true },
    });
    if (!order) throw new CatalogError("NOT_FOUND", "Order not found.");
    ensure(
      canViewOrder(actor, order) && order.customerId === userId(actor),
      "This isn’t your order.",
    );
    if (order.status !== "PENDING_PAYMENT")
      throw new CatalogError("WRONG_STATE", "This order isn’t waiting for a payment.");
    // Naira payments (D-071): the order stays in FCFA; the naira sent must cover it at today's rate.
    let foreign: { amount: string; currency: "NGN"; rate: string } | null = null;
    if (input.currency === "NGN") {
      const fx = await tx.tvExchangeRate.findUnique({
        where: { base_quote: { base: order.currency, quote: "NGN" } },
      });
      if (!fx)
        throw new CatalogError("NOT_AVAILABLE", "Naira payments aren’t available right now.");
      const rate = fx.rate.toFixed(6);
      if (!coversAmount(input.amount, order.amount.toFixed(2), rate))
        throw new CatalogError(
          "AMOUNT_MISMATCH",
          `At today’s rate, send at least ₦${convertUp(order.amount.toFixed(2), rate)}.`,
          { naira: convertUp(order.amount.toFixed(2), rate) },
        );
      foreign = { amount: input.amount, currency: "NGN", rate };
    } else if (!sameAmount(order.amount, input.amount))
      throw new CatalogError(
        "AMOUNT_MISMATCH",
        `The amount must be exactly ${order.amount.toFixed(0)} ${order.currency}.`,
        { amount: order.amount.toFixed(0) },
      );

    const payment = await tx.projectPayment.create({
      data: {
        orderId: order.id,
        submittedById: order.customerId,
        amount: order.amount,
        currency: order.currency,
        paidCurrency: foreign?.currency ?? null,
        paidAmount: foreign?.amount ?? null,
        exchangeRate: foreign?.rate ?? null,
        method: foreign ? "BANK_TRANSFER" : input.method,
        reference: input.payerReference,
        status: "PENDING_VERIFICATION",
        evidence: {
          create: input.evidence.map((e) => ({
            ...e,
            sizeBytes: BigInt(e.sizeBytes),
            uploadedById: order.customerId,
          })),
        },
      },
    });
    await tx.order.update({ where: { id: order.id }, data: { status: "PENDING_VERIFICATION" } });
    await writeAudit(tx, {
      app: "TECHVERSE",
      actor,
      action: "project_payment.submitted",
      targetType: "ProjectPayment",
      targetId: payment.id,
      after: {
        order: order.reference,
        amount: payment.amount.toFixed(2),
        method: payment.method,
        ...(foreign && { paid: `${foreign.amount} NGN`, rate: foreign.rate }),
      },
    });
    await publishPaymentSubmitted(tx, {
      paymentId: payment.id,
      paymentReference: order.reference,
      sourceSystem: "TECHVERSE",
      kind: "PROJECT_SALE",
      money: { amount: payment.amount.toFixed(2), currency: payment.currency },
      paidAt: payment.createdAt.toISOString(),
      method: payment.method,
      payerReference: input.payerReference,
      foreign: foreign
        ? {
            money: { amount: Number(foreign.amount).toFixed(2), currency: "NGN" },
            rate: foreign.rate,
          }
        : null,
      payer: {
        userId: order.customerId,
        displayName: order.customer.displayName,
        phone: order.customer.phone,
        email: order.customer.email,
      },
      property: null,
      period: null,
      submittedBy: { userId: order.customerId, label: order.customer.displayName },
      evidence: input.evidence,
    });
    return payment;
  });
}

export async function listMyOrders(db: Db, actor: Actor) {
  ensure(canPlaceOrder(actor));
  return db.order.findMany({
    where: { customerId: userId(actor)! },
    orderBy: { createdAt: "desc" },
    include: {
      project: {
        select: {
          slug: true,
          title: true,
          code: true,
          files: { select: { id: true, fileName: true, sizeBytes: true } },
        },
      },
      payments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true, rejectionReason: true, createdAt: true },
      },
      receipt: { select: { receiptNumber: true, issuedAt: true } },
      entitlement: { select: { revokedAt: true } },
    },
  });
}

// ----------------------------------------------------------------- downloads

/**
 * Server-side entitlement check for one file (spec §5). Logs the download.
 * Returns null when the caller may not have it — the route answers 404 so
 * file ids can't be probed.
 */
export async function authorizeDownload(db: Db, actor: Actor, fileId: string, ip: string | null) {
  const file = await db.projectFile.findUnique({ where: { id: fileId } });
  if (!file) return null;
  const uid = userId(actor);
  const entitlement = uid
    ? await db.entitlement.findUnique({
        where: { customerId_projectId: { customerId: uid, projectId: file.projectId } },
      })
    : null;
  if (!canDownload(actor, entitlement) && !canManageCatalog(actor)) return null;
  if (entitlement && canDownload(actor, entitlement)) {
    await db.downloadLog.create({
      data: { entitlementId: entitlement.id, fileId: file.id, ipAddress: ip },
    });
  }
  return {
    storageKey: file.storageKey,
    fileName: file.fileName,
    contentType: file.contentType,
    sizeBytes: Number(file.sizeBytes),
  };
}

/** Evidence images are visible to the customer who uploaded them and content admins. */
export async function authorizeEvidence(db: Db, actor: Actor, storageKey: string) {
  const ev = await db.projectPaymentEvidence.findUnique({
    where: { storageKey },
    include: { payment: { include: { order: true } } },
  });
  if (!ev || !canViewOrder(actor, ev.payment.order)) return null;
  return { storageKey: ev.storageKey, contentType: ev.contentType };
}

/** Everything a receipt shows (spec §23). */
export async function getReceipt(db: Db, actor: Actor, orderReference: string) {
  const order = await db.order.findUnique({
    where: { reference: orderReference },
    include: {
      receipt: true,
      project: { select: { title: true, code: true } },
      customer: { select: { displayName: true, email: true } },
      payments: { where: { status: "VERIFIED" }, take: 1 },
    },
  });
  if (!order || !order.receipt || !canViewOrder(actor, order)) return null;
  return { order, receipt: order.receipt, payment: order.payments[0] ?? null };
}

// ----------------------------------------------------------------- verification results (worker)

/**
 * payment.verified from TG Management → payment verified, order paid,
 * entitlement + receipt created, customer notified. Idempotent.
 */
export async function applyPaymentVerified(tx: Tx, p: PaymentVerifiedV1) {
  const payment = await tx.projectPayment.findUnique({
    where: { id: p.paymentId },
    include: { order: { include: { project: true } } },
  });
  if (!payment) throw new Error(`Unknown project payment ${p.paymentId}`);
  if (payment.status === "VERIFIED") return;
  if (payment.status !== "PENDING_VERIFICATION")
    throw new Error(`Payment ${p.paymentId} is ${payment.status}; cannot verify`);
  const { order } = payment;
  const now = new Date(p.verifiedAt);

  await tx.projectPayment.update({
    where: { id: payment.id },
    data: { status: "VERIFIED", verifiedById: p.verifiedBy.userId, verifiedAt: now },
  });
  await tx.order.update({ where: { id: order.id }, data: { status: "PAID" } });
  const entitlement = await tx.entitlement.upsert({
    where: { customerId_projectId: { customerId: order.customerId, projectId: order.projectId } },
    create: { customerId: order.customerId, projectId: order.projectId, orderId: order.id },
    update: { revokedAt: null, revokeReason: null },
  });
  const receipt = await tx.tvReceipt.create({
    data: {
      receiptNumber: await nextReference(tx, "TV-RCT", now),
      transactionReference: p.transactionReference,
      orderId: order.id,
      issuedAt: now,
    },
  });

  const actor = systemActor(`verified by ${p.verifiedBy.label}`);
  await writeAudit(tx, {
    app: "TECHVERSE",
    actor,
    action: "project_payment.verified",
    targetType: "ProjectPayment",
    targetId: payment.id,
    before: { status: payment.status },
    after: { status: "VERIFIED", transaction: p.transactionReference },
  });
  await writeAudit(tx, {
    app: "TECHVERSE",
    actor,
    action: "entitlement.granted",
    targetType: "Entitlement",
    targetId: entitlement.id,
    after: { order: order.reference },
  });
  await publishProjectPurchased(tx, {
    orderId: order.id,
    orderReference: order.reference,
    projectId: order.projectId,
    projectCode: order.project.code,
    customerUserId: order.customerId,
    entitlementId: entitlement.id,
    money: { amount: order.amount.toFixed(2), currency: order.currency },
    grantedAt: now.toISOString(),
  });
  await publishReceiptIssued(tx, {
    receiptId: receipt.id,
    receiptNumber: receipt.receiptNumber,
    sourceSystem: "TECHVERSE",
    paymentId: payment.id,
    transactionId: p.transactionId,
    storageKey: null,
    issuedAt: now.toISOString(),
  });
  await notify(tx, {
    app: "TECHVERSE",
    recipientUserId: order.customerId,
    channel: "IN_APP",
    type: "catalog.payment.verified",
    title: "Payment confirmed",
    body: `Your payment for “${order.project.title}” was confirmed. Your download is ready and receipt ${receipt.receiptNumber} is available.`,
    fr: {
      title: "Paiement confirmé",
      body: `Votre paiement pour « ${order.project.title} » est confirmé. Votre téléchargement est prêt et le reçu ${receipt.receiptNumber} est disponible.`,
    },
    related: { type: "Order", id: order.id },
  });
}

/** payment.rejected → payment rejected with reason; the order can take a new payment. */
export async function applyPaymentRejected(tx: Tx, p: PaymentRejectedV1) {
  const payment = await tx.projectPayment.findUnique({
    where: { id: p.paymentId },
    include: { order: { include: { project: true } } },
  });
  if (!payment) throw new Error(`Unknown project payment ${p.paymentId}`);
  if (payment.status === "REJECTED") return;
  if (payment.status !== "PENDING_VERIFICATION")
    throw new Error(`Payment ${p.paymentId} is ${payment.status}; cannot reject`);
  await tx.projectPayment.update({
    where: { id: payment.id },
    data: {
      status: "REJECTED",
      verifiedById: p.rejectedBy.userId,
      verifiedAt: new Date(p.rejectedAt),
      rejectionReason: p.reason,
    },
  });
  await tx.order.update({ where: { id: payment.orderId }, data: { status: "PENDING_PAYMENT" } });
  await writeAudit(tx, {
    app: "TECHVERSE",
    actor: systemActor(`rejected by ${p.rejectedBy.label}`),
    action: "project_payment.rejected",
    targetType: "ProjectPayment",
    targetId: payment.id,
    before: { status: payment.status },
    after: { status: "REJECTED" },
    reason: p.reason,
  });
  await notify(tx, {
    app: "TECHVERSE",
    recipientUserId: payment.order.customerId,
    channel: "IN_APP",
    type: "catalog.payment.rejected",
    title: "Payment not confirmed",
    body: `We couldn’t confirm your payment for “${payment.order.project.title}”: ${p.reason}. You can submit the payment details again.`,
    fr: {
      title: "Paiement non confirmé",
      body: `Nous n’avons pas pu confirmer votre paiement pour « ${payment.order.project.title} » : ${p.reason}. Vous pouvez renvoyer les détails du paiement.`,
    },
    related: { type: "Order", id: payment.orderId },
  });
}

/** Worker consumer for verification results about TechVerse payments. */
export const catalogPaymentResultsConsumer: Consumer = {
  name: "catalog.payment-results",
  handles: ["payment.verified", "payment.rejected"],
  async handle(tx, event: DeliveredEvent) {
    const payload = event.payload as PaymentVerifiedV1 | PaymentRejectedV1;
    if (payload.sourceSystem !== "TECHVERSE") return;
    if (event.type === "payment.verified")
      await applyPaymentVerified(tx, payload as PaymentVerifiedV1);
    else await applyPaymentRejected(tx, payload as PaymentRejectedV1);
  },
};

// ----------------------------------------------------------------- content admin

export async function listProjectsForAdmin(db: Db, actor: Actor) {
  ensure(canManageCatalog(actor));
  return db.project.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      department: true,
      category: true,
      _count: { select: { files: true, orders: true } },
    },
  });
}

export async function saveProject(db: Db, actor: Actor, id: string | null, raw: ProjectInput) {
  ensure(canManageCatalog(actor));
  const input = ProjectInput.parse(raw);
  return db.$transaction(async (tx) => {
    const before = id ? await tx.project.findUnique({ where: { id } }) : null;
    if (id && !before) throw new CatalogError("NOT_FOUND", "Project not found.");
    const data = { ...input, price: input.price };
    const project = before
      ? await tx.project.update({ where: { id: before.id }, data })
      : await tx.project.create({
          data: {
            ...data,
            code: `TV-PRJ-${String((await tx.project.count()) + 1).padStart(4, "0")}`,
            slug: `${slugify(input.title)}-${Math.random().toString(36).slice(2, 6)}`,
          },
        });
    await writeAudit(tx, {
      app: "TECHVERSE",
      actor,
      action: before ? "project.updated" : "project.created",
      targetType: "Project",
      targetId: project.id,
      before: before ?? undefined,
      after: project,
    });
    return project;
  });
}

export async function addProjectFile(
  db: Db,
  actor: Actor,
  projectId: string,
  file: { fileName: string; storageKey: string; contentType: string; sizeBytes: number },
) {
  ensure(canManageCatalog(actor));
  return db.$transaction(async (tx) => {
    const created = await tx.projectFile.create({
      data: { projectId, ...file, sizeBytes: BigInt(file.sizeBytes) },
    });
    await writeAudit(tx, {
      app: "TECHVERSE",
      actor,
      action: "project_file.added",
      targetType: "ProjectFile",
      targetId: created.id,
      after: { projectId, fileName: file.fileName, sizeBytes: file.sizeBytes },
    });
    return created;
  });
}

export async function getProjectForAdmin(db: Db, actor: Actor, id: string) {
  ensure(canManageCatalog(actor));
  const [project, f] = await Promise.all([
    db.project.findUnique({ where: { id }, include: { files: true } }),
    facets(db),
  ]);
  return { project, facets: f };
}

export const catalogFacets = (db: Db) => facets(db);

// ------------------------------------------------- departments and categories

const TaxonomyName = z.string().trim().min(2, "Enter a name (2–80 characters)").max(80);

/** Departments and categories projects are filed under, with how many projects use each. */
export async function listTaxonomy(db: Db, actor: Actor) {
  ensure(canManageCatalog(actor));
  const [departments, categories] = await Promise.all([
    db.department.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { projects: true } } },
    }),
    db.projectCategory.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { projects: true } } },
    }),
  ]);
  return { departments, categories };
}

/** Create or rename a department. Renaming keeps every project attached; nothing is deleted. */
export async function saveDepartment(
  db: Db,
  actor: Actor,
  id: string | null,
  raw: { name: string; faculty?: string | null },
) {
  ensure(canManageCatalog(actor));
  const name = TaxonomyName.parse(raw.name);
  const faculty = raw.faculty?.trim() ? raw.faculty.trim().slice(0, 120) : null;
  return db.$transaction(async (tx) => {
    const clash = await tx.department.findFirst({
      where: { name: { equals: name, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) },
    });
    if (clash) throw new CatalogError("DUPLICATE", `“${name}” already exists.`);
    const before = id ? await tx.department.findUnique({ where: { id } }) : null;
    if (id && !before) throw new CatalogError("NOT_FOUND", "Department not found.");
    const saved = before
      ? await tx.department.update({ where: { id: before.id }, data: { name, faculty } })
      : await tx.department.create({ data: { name, faculty } });
    await writeAudit(tx, {
      app: "TECHVERSE",
      actor,
      action: before ? "department.updated" : "department.created",
      targetType: "Department",
      targetId: saved.id,
      before: before ?? undefined,
      after: saved,
    });
    return saved;
  });
}

/** Create or rename a category. The slug (used in filter links) is fixed when created. */
export async function saveProjectCategory(
  db: Db,
  actor: Actor,
  id: string | null,
  raw: { name: string },
) {
  ensure(canManageCatalog(actor));
  const name = TaxonomyName.parse(raw.name);
  return db.$transaction(async (tx) => {
    const clash = await tx.projectCategory.findFirst({
      where: { name: { equals: name, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) },
    });
    if (clash) throw new CatalogError("DUPLICATE", `“${name}” already exists.`);
    const before = id ? await tx.projectCategory.findUnique({ where: { id } }) : null;
    if (id && !before) throw new CatalogError("NOT_FOUND", "Category not found.");
    let slug = before?.slug ?? slugify(name);
    if (!before && (await tx.projectCategory.findUnique({ where: { slug } })))
      slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    const saved = before
      ? await tx.projectCategory.update({ where: { id: before.id }, data: { name } })
      : await tx.projectCategory.create({ data: { name, slug } });
    await writeAudit(tx, {
      app: "TECHVERSE",
      actor,
      action: before ? "category.updated" : "category.created",
      targetType: "ProjectCategory",
      targetId: saved.id,
      before: before ?? undefined,
      after: saved,
    });
    return saved;
  });
}

// ----------------------------------------------------------------- naira rate (D-071)

/** The current naira rate for showing prices, or null when TG Management hasn't set one. */
export async function nairaRate(db: Db) {
  const fx = await db.tvExchangeRate.findUnique({
    where: { base_quote: { base: "XOF", quote: "NGN" } },
  });
  return fx ? { rate: fx.rate.toFixed(6), effectiveAt: fx.effectiveAt } : null;
}

/** Outbox consumer: exchange-rate.set → TechVerse's copy of the current rate. */
export const catalogRateConsumer: Consumer = {
  name: "catalog.exchange-rate",
  handles: ["exchange-rate.set"],
  async handle(tx, event) {
    if (event.type !== "exchange-rate.set") return;
    const p = event.payload as ExchangeRateSetV1;
    const at = new Date(p.effectiveAt);
    const current = await tx.tvExchangeRate.findUnique({
      where: { base_quote: { base: p.base, quote: p.quote } },
    });
    if (current && current.effectiveAt >= at) return; // an older rate arriving late
    await tx.tvExchangeRate.upsert({
      where: { base_quote: { base: p.base, quote: p.quote } },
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
