/**
 * The TG Management ledger (spec §20–§23, §26): manual records, drafts,
 * cancellation, adjustments, categories, businesses, dashboard figures,
 * reports and CSV export. Money is summed in exact minor units.
 */
import { z } from "zod";
import {
  nextReference,
  type Db,
  type Prisma,
  type TransactionStatus,
} from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import { ensure, type Actor } from "@techverse/platform-auth";
import type { DeliveredEvent, HousingSnapshotV1 } from "@techverse/platform-contracts";
import type { Consumer } from "@techverse/platform-outbox";
import {
  canAdjustTransaction,
  canExportReports,
  canManageBusinessSetup,
  canRecordTransaction,
  canViewAuditTrail,
  canViewLedger,
} from "./policies.ts";
import { LedgerError } from "./service.ts";

const admin = (a: Actor) => a as Extract<Actor, { kind: "user" }>;
const money = z
  .string()
  .trim()
  .regex(/^\d{1,16}(\.\d{1,2})?$/, "Enter an amount in FCFA, e.g. 25000");

/** Exact decimal sums: "1234.5" → 123450n. */
const minor = (d: { toFixed(n: number): string } | string) => {
  const [w, f = ""] = (typeof d === "string" ? d : d.toFixed(2)).split(".");
  return BigInt(w!) * 100n + BigInt((f + "00").slice(0, 2));
};
const fromMinor = (n: bigint) => Number(n) / 100;

// ----------------------------------------------------------------- filters

export const LedgerFilters = z.object({
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
  business: z.string().uuid().optional().catch(undefined),
  category: z.string().uuid().optional().catch(undefined),
  status: z
    .enum(["DRAFT", "PENDING_VERIFICATION", "VERIFIED", "REJECTED", "CANCELLED", "ADJUSTED"])
    .optional()
    .catch(undefined),
  direction: z.enum(["INCOME", "EXPENSE"]).optional().catch(undefined),
  property: z.string().uuid().optional().catch(undefined),
  q: z.preprocess(
    (v) => (typeof v === "string" ? v.trim().slice(0, 60) : undefined),
    z.string().optional(),
  ),
  page: z.preprocess((v) => Number(v ?? 1), z.number().int().min(1).max(1000)).catch(1),
});
export type LedgerFilters = z.infer<typeof LedgerFilters>;

export function parseFilters(raw: Record<string, string | string[] | undefined>): LedgerFilters {
  return LedgerFilters.parse(
    Object.fromEntries(
      Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v || undefined]),
    ),
  );
}

/** Date range in Benin time (UTC+1), inclusive of `to`. */
function whereFor(f: LedgerFilters): Prisma.TransactionWhereInput {
  const and: Prisma.TransactionWhereInput[] = [];
  if (f.from) and.push({ occurredAt: { gte: new Date(`${f.from}T00:00:00+01:00`) } });
  if (f.to)
    and.push({
      occurredAt: { lt: new Date(new Date(`${f.to}T00:00:00+01:00`).getTime() + 86_400_000) },
    });
  if (f.business) and.push({ businessEntityId: f.business });
  if (f.category) and.push({ categoryId: f.category });
  if (f.status) and.push({ status: f.status });
  if (f.direction) and.push({ direction: f.direction });
  if (f.property) and.push({ propertyRefId: f.property });
  if (f.q)
    and.push({
      OR: [
        { reference: { contains: f.q, mode: "insensitive" } },
        { paymentReference: { contains: f.q, mode: "insensitive" } },
        { customerRef: { displayName: { contains: f.q, mode: "insensitive" } } },
        { notes: { contains: f.q, mode: "insensitive" } },
      ],
    });
  return { AND: and };
}

const listInclude = {
  businessEntity: true,
  category: true,
  customerRef: true,
  propertyRef: true,
} satisfies Prisma.TransactionInclude;
export const PAGE = 25;

export async function listTransactions(db: Db, actor: Actor, f: LedgerFilters) {
  ensure(canViewLedger(actor));
  const where = whereFor(f);
  const [rows, total] = await Promise.all([
    db.transaction.findMany({
      where,
      include: listInclude,
      orderBy: [{ occurredAt: "desc" }, { reference: "desc" }],
      skip: (f.page - 1) * PAGE,
      take: PAGE,
    }),
    db.transaction.count({ where }),
  ]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE)) };
}

/** One record with everything needed to judge it: evidence, receipts, corrections, history. */
export async function getTransaction(db: Db, actor: Actor, id: string) {
  ensure(canViewLedger(actor));
  const t = await db.transaction.findUnique({
    where: { id },
    include: {
      ...listInclude,
      evidence: true,
      receiptRefs: true,
      adjusts: true,
      adjustments: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!t) return null;
  const [audit, people] = await Promise.all([
    db.auditLog.findMany({
      where: { targetType: "Transaction", targetId: id },
      orderBy: { occurredAt: "asc" },
    }),
    db.user.findMany({
      where: {
        id: { in: [t.submittedById, t.verifiedById].filter((x): x is string => Boolean(x)) },
      },
      select: { id: true, displayName: true },
    }),
  ]);
  const name = (uid: string | null) => people.find((p) => p.id === uid)?.displayName ?? null;
  return {
    ...t,
    audit,
    submittedByName: name(t.submittedById) ?? t.submittedByLabel,
    verifiedByName: name(t.verifiedById),
  };
}

// ----------------------------------------------------------------- manual records (spec §21–§22)

export const RecordInput = z.object({
  businessEntityId: z.string().uuid("Choose a business"),
  categoryId: z.string().uuid("Choose a category"),
  amount: money,
  occurredOn: z.iso.date("Choose the date"),
  paymentMethod: z.string().trim().max(40).optional(),
  paymentReference: z.string().trim().max(80).optional(),
  party: z.string().trim().max(120).optional(),
  propertyRefId: z.string().uuid().optional(),
  notes: z.string().trim().max(1000).optional(),
  submit: z.boolean(),
  evidence: z
    .array(
      z.object({
        storageKey: z.string(),
        contentType: z.string(),
        sizeBytes: z.number().int().positive(),
      }),
    )
    .max(5),
});
export type RecordInput = z.infer<typeof RecordInput>;

/** An admin records income or an expense. Direction comes from the category; draft or straight to verification. */
export async function recordTransaction(db: Db, actor: Actor, raw: RecordInput) {
  ensure(canRecordTransaction(actor));
  const input = RecordInput.parse(raw);
  const me = admin(actor);
  return db.$transaction(async (tx) => {
    const category = await tx.transactionCategory.findUnique({ where: { id: input.categoryId } });
    if (!category || !category.isActive)
      throw new LedgerError("INVALID_INPUT", "Choose an active category.");
    const business = await tx.businessEntity.findUnique({ where: { id: input.businessEntityId } });
    if (!business || !business.isActive)
      throw new LedgerError("INVALID_INPUT", "Choose an active business.");
    if (minor(input.amount) <= 0n)
      throw new LedgerError("INVALID_INPUT", "The amount must be more than zero.");
    const customer = input.party
      ? await tx.customerReference.create({ data: { displayName: input.party } })
      : null;
    const t = await tx.transaction.create({
      data: {
        reference: await nextReference(tx, "TGM-TXN"),
        businessEntityId: business.id,
        categoryId: category.id,
        direction: category.direction,
        amount: input.amount,
        occurredAt: new Date(`${input.occurredOn}T12:00:00+01:00`),
        paymentMethod: input.paymentMethod || null,
        paymentReference: input.paymentReference || null,
        customerRefId: customer?.id ?? null,
        propertyRefId: input.propertyRefId ?? null,
        notes: input.notes || null,
        status: input.submit ? "PENDING_VERIFICATION" : "DRAFT",
        sourceSystem: "MANAGEMENT",
        submittedById: me.userId,
        submittedByLabel: me.label,
        evidence: {
          create: input.evidence.map((e) => ({
            ...e,
            sizeBytes: BigInt(e.sizeBytes),
            sourceSystem: "MANAGEMENT" as const,
            uploadedByLabel: me.label,
          })),
        },
      },
    });
    await writeAudit(tx, {
      app: "MANAGEMENT",
      actor,
      action: input.submit ? "transaction.recorded" : "transaction.drafted",
      targetType: "Transaction",
      targetId: t.id,
      after: {
        reference: t.reference,
        amount: input.amount,
        direction: t.direction,
        status: t.status,
      },
    });
    return t;
  });
}

/** Send a draft for verification by any admin. */
export async function submitDraft(db: Db, actor: Actor, id: string) {
  ensure(canRecordTransaction(actor));
  return db.$transaction(async (tx) => {
    const t = await tx.transaction.findUnique({ where: { id } });
    if (!t || t.status !== "DRAFT")
      throw new LedgerError("WRONG_STATE", "Only drafts can be submitted.");
    await tx.transaction.update({
      where: { id, status: "DRAFT" },
      data: { status: "PENDING_VERIFICATION" },
    });
    await writeAudit(tx, {
      app: "MANAGEMENT",
      actor,
      action: "transaction.submitted",
      targetType: "Transaction",
      targetId: id,
      before: { status: "DRAFT" },
      after: { status: "PENDING_VERIFICATION" },
    });
  });
}

/** Cancel a draft or a pending record entered in TG Management (payments from other apps are rejected instead). */
export async function cancelTransaction(db: Db, actor: Actor, id: string, reason: string) {
  ensure(canRecordTransaction(actor));
  if (reason.trim().length < 5)
    throw new LedgerError("INVALID_INPUT", "Give a reason (at least 5 characters).");
  return db.$transaction(async (tx) => {
    const t = await tx.transaction.findUnique({ where: { id } });
    if (!t || !["DRAFT", "PENDING_VERIFICATION"].includes(t.status))
      throw new LedgerError("WRONG_STATE", "Only drafts and pending records can be cancelled.");
    if (t.sourceSystem !== "MANAGEMENT")
      throw new LedgerError(
        "WRONG_STATE",
        "Payments from TG Housing or TechVerse are rejected with a reason, not cancelled.",
      );
    await tx.transaction.update({
      where: { id, status: t.status },
      data: { status: "CANCELLED", rejectionReason: reason.trim() },
    });
    await writeAudit(tx, {
      app: "MANAGEMENT",
      actor,
      action: "transaction.cancelled",
      targetType: "Transaction",
      targetId: id,
      before: { status: t.status },
      after: { status: "CANCELLED" },
      reason: reason.trim(),
    });
  });
}

/**
 * Correct a verified record without editing it: a new adjustment record with
 * the corrected amount goes to verification; once verified, the original is
 * marked ADJUSTED (see verifyTransaction). Reports count only verified rows.
 */
export async function requestAdjustment(
  db: Db,
  actor: Actor,
  id: string,
  input: { amount: string; reason: string },
) {
  ensure(canAdjustTransaction(actor));
  const amount = money.parse(input.amount);
  if (input.reason.trim().length < 5)
    throw new LedgerError("INVALID_INPUT", "Explain the correction (at least 5 characters).");
  const me = admin(actor);
  return db.$transaction(async (tx) => {
    const orig = await tx.transaction.findUnique({ where: { id } });
    if (!orig || orig.status !== "VERIFIED")
      throw new LedgerError("WRONG_STATE", "Only verified records can be adjusted.");
    const open = await tx.transaction.count({
      where: { adjustsId: id, status: { in: ["DRAFT", "PENDING_VERIFICATION"] } },
    });
    if (open)
      throw new LedgerError(
        "WRONG_STATE",
        "A correction for this record is already waiting for verification.",
      );
    if (minor(amount) === minor(orig.amount))
      throw new LedgerError("INVALID_INPUT", "The corrected amount is the same as the original.");
    const adj = await tx.transaction.create({
      data: {
        reference: await nextReference(tx, "TGM-TXN"),
        businessEntityId: orig.businessEntityId,
        categoryId: orig.categoryId,
        direction: orig.direction,
        amount,
        currency: orig.currency,
        occurredAt: orig.occurredAt,
        propertyRefId: orig.propertyRefId,
        customerRefId: orig.customerRefId,
        paymentMethod: orig.paymentMethod,
        paymentReference: orig.paymentReference,
        status: "PENDING_VERIFICATION",
        sourceSystem: "MANAGEMENT",
        submittedById: me.userId,
        submittedByLabel: me.label,
        notes: `Correction of ${orig.reference}: ${input.reason.trim()}`,
        adjustsId: orig.id,
      },
    });
    await writeAudit(tx, {
      app: "MANAGEMENT",
      actor,
      action: "transaction.adjustment_requested",
      targetType: "Transaction",
      targetId: orig.id,
      after: { adjustment: adj.reference, from: orig.amount.toFixed(2), to: amount },
      reason: input.reason.trim(),
    });
    return adj;
  });
}

// ----------------------------------------------------------------- setup: businesses and categories (spec §20–§21)

export async function ledgerSetup(db: Db, actor: Actor) {
  ensure(canViewLedger(actor));
  const [businesses, categories, properties] = await Promise.all([
    db.businessEntity.findMany({ orderBy: { name: "asc" } }),
    db.transactionCategory.findMany({ orderBy: [{ direction: "asc" }, { name: "asc" }] }),
    db.propertyReference.findMany({ orderBy: { label: "asc" } }),
  ]);
  return { businesses, categories, properties };
}

export async function saveBusiness(
  db: Db,
  actor: Actor,
  id: string | null,
  input: { code: string; name: string; isActive: boolean },
) {
  ensure(canManageBusinessSetup(actor));
  const code = input.code.trim().toUpperCase();
  if (!/^[A-Z]{2,6}$/.test(code))
    throw new LedgerError("INVALID_INPUT", "Code: 2–6 capital letters, e.g. TGA.");
  if (input.name.trim().length < 2) throw new LedgerError("INVALID_INPUT", "Enter a name.");
  return db.$transaction(async (tx) => {
    const before = id ? await tx.businessEntity.findUnique({ where: { id } }) : null;
    const b = before
      ? await tx.businessEntity.update({
          where: { id: before.id },
          data: { name: input.name.trim(), isActive: input.isActive },
        })
      : await tx.businessEntity.create({
          data: { code, name: input.name.trim(), isActive: input.isActive },
        });
    await writeAudit(tx, {
      app: "MANAGEMENT",
      actor,
      action: before ? "business.updated" : "business.created",
      targetType: "BusinessEntity",
      targetId: b.id,
      before: before ?? undefined,
      after: b,
    });
    return b;
  });
}

export async function saveCategory(
  db: Db,
  actor: Actor,
  id: string | null,
  input: { name: string; direction: "INCOME" | "EXPENSE"; isActive: boolean },
) {
  ensure(canManageBusinessSetup(actor));
  const name = input.name.trim();
  if (name.length < 2) throw new LedgerError("INVALID_INPUT", "Enter a name.");
  return db.$transaction(async (tx) => {
    const before = id ? await tx.transactionCategory.findUnique({ where: { id } }) : null;
    // Direction is fixed once a category exists, so existing records keep their meaning.
    const c = before
      ? await tx.transactionCategory.update({
          where: { id: before.id },
          data: { name, isActive: input.isActive },
        })
      : await tx.transactionCategory.create({
          data: {
            name,
            direction: input.direction,
            isActive: input.isActive,
            slug: `${name
              .toLowerCase()
              .normalize("NFKD")
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/(^-|-$)/g, "")}-${Math.random().toString(36).slice(2, 5)}`,
          },
        });
    await writeAudit(tx, {
      app: "MANAGEMENT",
      actor,
      action: before ? "category.updated" : "category.created",
      targetType: "TransactionCategory",
      targetId: c.id,
      before: before ?? undefined,
      after: c,
    });
    return c;
  });
}

// ----------------------------------------------------------------- dashboard & reports (spec §26)

type Row = {
  amount: { toFixed(n: number): string };
  direction: "INCOME" | "EXPENSE";
  status: TransactionStatus;
  occurredAt: Date;
  businessEntity: { name: string };
  category: { name: string };
  propertyRef: { label: string } | null;
};

function summarise(rows: Row[]) {
  const verified = rows.filter((r) => r.status === "VERIFIED");
  const sum = (rs: Row[]) => rs.reduce((n, r) => n + minor(r.amount), 0n);
  const income = sum(verified.filter((r) => r.direction === "INCOME"));
  const expense = sum(verified.filter((r) => r.direction === "EXPENSE"));
  const pending = rows.filter((r) => r.status === "PENDING_VERIFICATION");
  const group = (key: (r: Row) => string | null, rs: Row[]) => {
    const m = new Map<string, bigint>();
    for (const r of rs) {
      const k = key(r);
      if (k) m.set(k, (m.get(k) ?? 0n) + minor(r.amount));
    }
    return [...m.entries()]
      .map(([label, v]) => ({ label, value: fromMinor(v) }))
      .sort((a, b) => b.value - a.value);
  };
  const inc = verified.filter((r) => r.direction === "INCOME");
  return {
    income: fromMinor(income),
    expense: fromMinor(expense),
    net: fromMinor(income - expense),
    pendingCount: pending.length,
    pendingAmount: fromMinor(sum(pending)),
    verifiedCount: verified.length,
    incomeByBusiness: group((r) => r.businessEntity.name, inc),
    incomeByProperty: group((r) => r.propertyRef?.label ?? null, inc),
    expenseByCategory: group(
      (r) => r.category.name,
      verified.filter((r) => r.direction === "EXPENSE"),
    ),
    incomeByCategory: group((r) => r.category.name, inc),
  };
}

/** Everything on the dashboard, computed from ledger rows (never typed in). */
export async function dashboard(db: Db, actor: Actor, f: LedgerFilters) {
  ensure(canViewLedger(actor));
  const now = new Date();
  const from =
    f.from ??
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10);
  const scoped = { ...f, from, status: undefined, page: 1 };
  const sixMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
  const [rows, trend, recent, snapshot, tasks] = await Promise.all([
    db.transaction.findMany({ where: whereFor(scoped), include: listInclude }),
    db.transaction.findMany({
      where: {
        ...whereFor({ ...f, from: undefined, to: undefined, status: undefined, page: 1 }),
        status: "VERIFIED",
        occurredAt: { gte: sixMonthsAgo },
      },
      select: { amount: true, direction: true, occurredAt: true },
    }),
    db.auditLog.findMany({
      where: { app: "MANAGEMENT" },
      orderBy: { occurredAt: "desc" },
      take: 8,
    }),
    db.housingSnapshot.findFirst({ orderBy: { capturedAt: "desc" } }),
    db.task.count({
      where: { status: { notIn: ["COMPLETED", "CANCELLED"] }, dueDate: { lt: now } },
    }),
  ]);
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1));
    const key = d.toISOString().slice(0, 7);
    const inMonth = trend.filter((t) => t.occurredAt.toISOString().slice(0, 7) === key);
    const total = (dir: string) =>
      fromMinor(
        inMonth.filter((t) => t.direction === dir).reduce((n, t) => n + minor(t.amount), 0n),
      );
    return {
      month: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
      /** YYYY-MM, so screens can name the month in their own language. */
      key,
      income: total("INCOME"),
      expense: total("EXPENSE"),
    };
  });
  return {
    range: { from, to: f.to ?? null },
    ...summarise(rows),
    months,
    recent,
    housing: snapshot
      ? { ...(snapshot.payload as unknown as HousingSnapshotV1), receivedAt: snapshot.createdAt }
      : null,
    overdueTasks: tasks,
  };
}

/** Filtered report: rows + totals. Same rules as the dashboard (verified rows count). */
export async function report(db: Db, actor: Actor, f: LedgerFilters, exportedAs?: "CSV" | "PDF") {
  ensure(canExportReports(actor));
  // Exports of financial data are recorded (who, what filters, when).
  if (exportedAs)
    await writeAudit(db, {
      app: "MANAGEMENT",
      actor,
      action: "report.exported",
      targetType: "Report",
      targetId: exportedAs,
      after: { ...f, page: undefined },
    });
  const rows = await db.transaction.findMany({
    where: whereFor(f),
    include: listInclude,
    orderBy: [{ occurredAt: "asc" }, { reference: "asc" }],
    take: 5000,
  });
  return { rows, totals: summarise(rows) };
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Neutralise spreadsheet formulas (CSV injection) and quote everything.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export function reportCsv(rows: Awaited<ReturnType<typeof report>>["rows"]): string {
  const head = [
    "Reference",
    "Date",
    "Business",
    "Category",
    "Direction",
    "Amount",
    "Currency",
    "Status",
    "Property",
    "Party",
    "Method",
    "Payment reference",
    "Source",
    "Submitted by",
  ];
  const lines = rows.map((r) =>
    [
      r.reference,
      r.occurredAt.toISOString().slice(0, 10),
      r.businessEntity.name,
      r.category.name,
      r.direction,
      r.amount.toFixed(2),
      r.currency,
      r.status,
      r.propertyRef?.label,
      r.customerRef?.displayName,
      r.paymentMethod,
      r.paymentReference,
      r.sourceSystem,
      r.submittedByLabel,
    ]
      .map(csvCell)
      .join(","),
  );
  return "﻿" + [head.map(csvCell).join(","), ...lines].join("\r\n") + "\r\n";
}

// ----------------------------------------------------------------- audit trail viewer (spec §25)

export const AUDIT_PAGE = 50;
export async function listAudit(
  db: Db,
  actor: Actor,
  f: { app?: string; action?: string; target?: string; page?: number },
) {
  ensure(canViewAuditTrail(actor));
  const where: Prisma.AuditLogWhereInput = {
    ...(f.app && ["TECHVERSE", "HOUSING", "MANAGEMENT"].includes(f.app)
      ? { app: f.app as "MANAGEMENT" }
      : {}),
    ...(f.action ? { action: { contains: f.action.slice(0, 60) } } : {}),
    ...(f.target
      ? {
          OR: [
            { targetId: f.target.slice(0, 60) },
            { targetType: { contains: f.target.slice(0, 60), mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const page = Math.max(1, Math.min(1000, f.page ?? 1));
  const [rows, total] = await Promise.all([
    db.auditLog.findMany({
      where,
      orderBy: { id: "desc" },
      skip: (page - 1) * AUDIT_PAGE,
      take: AUDIT_PAGE,
    }),
    db.auditLog.count({ where }),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / AUDIT_PAGE)) };
}

export async function listReceipts(db: Db, actor: Actor) {
  ensure(canViewLedger(actor));
  return db.receiptReference.findMany({
    orderBy: { issuedAt: "desc" },
    take: 200,
    include: { transaction: { include: { businessEntity: true, customerRef: true } } },
  });
}

// ----------------------------------------------------------------- housing snapshot (contract consumer)

/** housing.snapshot → stored for the dashboard; old snapshots older than 30 days are pruned. */
export const housingSnapshotConsumer: Consumer = {
  name: "ledger.housing-snapshot",
  handles: ["housing.snapshot"],
  async handle(tx, event: DeliveredEvent) {
    const p = event.payload as HousingSnapshotV1;
    await tx.housingSnapshot.upsert({
      where: { sourceEventId: event.id },
      create: { sourceEventId: event.id, capturedAt: new Date(p.capturedAt), payload: p as object },
      update: {},
    });
    await tx.housingSnapshot.deleteMany({
      where: { capturedAt: { lt: new Date(Date.now() - 30 * 86_400_000) } },
    });
  },
};

/** A receipt issued by TG Management for income recorded here (D-009). */
export async function getManagementReceipt(db: Db, actor: Actor, receiptNumber: string) {
  ensure(canViewLedger(actor));
  return db.receiptReference.findFirst({
    where: { receiptNumber, issuedBy: "MANAGEMENT" },
    include: {
      transaction: {
        include: { businessEntity: true, category: true, customerRef: true, propertyRef: true },
      },
    },
  });
}
