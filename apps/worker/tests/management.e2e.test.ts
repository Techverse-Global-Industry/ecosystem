/**
 * TG Management end to end against real PostgreSQL (spec §18–§27, §44 F):
 * manual records, drafts, receipts for direct income, non-destructive
 * corrections, dashboard/report figures computed from rows, CSV export,
 * configurable categories, record comments, planning, the housing snapshot
 * and the audit viewer.
 */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type Db } from "@techverse/platform-db";
import { ForbiddenError } from "@techverse/platform-auth";
import {
  cancelTransaction,
  dashboard,
  getTransaction,
  listAudit,
  LedgerError,
  recordTransaction,
  rejectTransaction,
  report,
  reportCsv,
  requestAdjustment,
  saveCategory,
  submitDraft,
  verifyTransaction,
} from "@techverse/domain-ledger";
import { addComment, createTask, listComments, moveTask, OpsError } from "@techverse/domain-ops";
import { createActiveTenancy, createUser, testDatabaseUrl, userActor } from "@techverse/testing";
import { deliverOutbox } from "../jobs/deliver-outbox.ts";
import { housingSnapshot } from "../jobs/housing-snapshot.ts";

let db: Db;
const quiet = { logger: { info() {}, warn() {}, error() {} } };
const deliverAll = async () => {
  for (let i = 0; i < 6; i++) if ((await deliverOutbox(db, quiet)).claimed === 0) return;
};
let a1: ReturnType<typeof userActor>;
let a2: ReturnType<typeof userActor>;
let biz: { id: string };
let incomeCat: { id: string };
let expenseCat: { id: string };
const tag = randomUUID()
  .slice(0, 4)
  .toUpperCase()
  .replace(/[^A-Z]/g, "X");

async function adminActor(name: string) {
  const u = await createUser(db, { displayName: name });
  await db.adminProfile.create({ data: { userId: u.id, fullName: name } });
  return userActor(u.id, [["MANAGEMENT", "MANAGEMENT_ADMIN"]], { label: name });
}
const base = (over: Partial<Parameters<typeof recordTransaction>[2]> = {}) => ({
  businessEntityId: biz.id,
  categoryId: incomeCat.id,
  amount: "50000",
  occurredOn: "2026-12-05",
  submit: true,
  evidence: [],
  ...over,
});

beforeAll(async () => {
  db = createDb(testDatabaseUrl());
  a1 = await adminActor("Kossi Agbo");
  a2 = await adminActor("Afiavi Houngbo");
  biz = await db.businessEntity.create({
    data: { code: `T${tag}`.slice(0, 6), name: `Test business ${tag}` },
  });
  incomeCat = await saveCategory(db, a1, null, {
    name: `Consulting ${tag}`,
    direction: "INCOME",
    isActive: true,
  });
  expenseCat = await saveCategory(db, a1, null, {
    name: `Fuel ${tag}`,
    direction: "EXPENSE",
    isActive: true,
  });
  for (const [code, name] of [
    ["TGH", "TG Housing"],
    ["TVG", "TechVerse Global"],
  ] as const)
    await db.businessEntity.upsert({ where: { code }, create: { code, name }, update: {} });
  for (const [slug, name] of [
    ["rent", "Rent"],
    ["project-sales", "Project/resource sales"],
  ] as const)
    await db.transactionCategory.upsert({
      where: { slug },
      create: { slug, name, direction: "INCOME" },
      update: {},
    });
});
afterAll(() => db.$disconnect());

describe("manual records (spec §21–§23)", () => {
  it("direct income: draft → submit → verified by another admin → TGM receipt linked", async () => {
    const t = await recordTransaction(db, a1, base({ submit: false, party: "Workshop client" }));
    expect(t.status).toBe("DRAFT");
    expect(t.direction).toBe("INCOME"); // from the category
    await expect(verifyTransaction(db, a2, t.id)).rejects.toBeInstanceOf(LedgerError); // drafts aren't verifiable
    await submitDraft(db, a1, t.id);
    await verifyTransaction(db, a2, t.id);
    const full = await getTransaction(db, a1, t.id);
    expect(full?.status).toBe("VERIFIED");
    expect(full?.receiptRefs[0]).toMatchObject({ issuedBy: "MANAGEMENT" });
    expect(full?.receiptRefs[0]?.receiptNumber).toMatch(/^TGM-RCT-\d{4}-\d{6}$/);
    expect(full?.audit.map((a) => a.action)).toEqual([
      "transaction.drafted",
      "transaction.submitted",
      "transaction.verified",
      "receipt.issued",
    ]);
    expect(full?.verifiedByName).toBe("Afiavi Houngbo");
  });

  it("two-person rule: the admin who recorded it can't verify or reject it (D-056)", async () => {
    const t = await recordTransaction(db, a1, base({ party: "Self-check client" }));
    await expect(verifyTransaction(db, a1, t.id)).rejects.toMatchObject({ code: "SELF_DECISION" });
    await expect(rejectTransaction(db, a1, t.id, "Changed my mind")).rejects.toMatchObject({
      code: "SELF_DECISION",
    });
    const still = await getTransaction(db, a1, t.id);
    expect(still?.status).toBe("PENDING_VERIFICATION");
    expect(still?.audit.map((a) => a.action)).toEqual(["transaction.recorded"]);
    // A second admin can decide (rejected here so the dashboard totals below stay unchanged).
    await rejectTransaction(db, a2, t.id, "Duplicate of an earlier entry");
    expect((await getTransaction(db, a1, t.id))?.verifiedByName).toBe("Afiavi Houngbo");
  });

  it("expenses take their direction from the category and get no receipt", async () => {
    const t = await recordTransaction(db, a1, base({ categoryId: expenseCat.id, amount: "12500" }));
    expect(t.direction).toBe("EXPENSE");
    await verifyTransaction(db, a2, t.id);
    expect((await getTransaction(db, a1, t.id))?.receiptRefs).toHaveLength(0);
  });

  it("refuses inactive categories, zero amounts and non-admins", async () => {
    const off = await saveCategory(db, a1, null, {
      name: `Old ${tag}`,
      direction: "INCOME",
      isActive: false,
    });
    await expect(recordTransaction(db, a1, base({ categoryId: off.id }))).rejects.toThrow(
      /active category/,
    );
    await expect(recordTransaction(db, a1, base({ amount: "0" }))).rejects.toThrow(
      /more than zero/,
    );
    await expect(
      recordTransaction(db, userActor(randomUUID(), [["HOUSING", "HOUSING_ADMIN"]]), base()),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      recordTransaction(
        db,
        userActor(a1.kind === "user" ? a1.userId : "", [["MANAGEMENT", "MANAGEMENT_ADMIN"]], {
          twoFactorVerified: false,
        }),
        base(),
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("cancels own drafts with a reason, never payments from other apps", async () => {
    const t = await recordTransaction(db, a1, base({ submit: false }));
    await expect(cancelTransaction(db, a1, t.id, "no")).rejects.toThrow(/reason/);
    await cancelTransaction(db, a1, t.id, "Entered twice by mistake");
    expect((await db.transaction.findUniqueOrThrow({ where: { id: t.id } })).status).toBe(
      "CANCELLED",
    );
    const { tenancy, user } = await createActiveTenancy(db);
    const p = await db.rentPayment.create({
      data: {
        reference: `P-${randomUUID().slice(0, 8)}`,
        tenancyId: tenancy.id,
        periodStart: new Date("2026-12-01"),
        periodEnd: new Date("2026-12-31"),
        amount: "45000",
        paidAt: new Date(),
        method: "MOBILE_MONEY",
        submittedById: user.id,
      },
    });
    const housingTxn = await db.transaction.create({
      data: {
        reference: `X-${randomUUID().slice(0, 8)}`,
        businessEntityId: biz.id,
        categoryId: incomeCat.id,
        direction: "INCOME",
        amount: "45000",
        occurredAt: new Date(),
        status: "PENDING_VERIFICATION",
        sourceSystem: "HOUSING",
        sourceRecordId: p.id,
        submittedByLabel: "tenant",
      },
    });
    await expect(cancelTransaction(db, a1, housingTxn.id, "Not allowed here")).rejects.toThrow(
      /rejected with a reason/,
    );
  });
});

describe("corrections never edit verified records (spec §14, §21)", () => {
  it("adjustment → verified → original becomes ADJUSTED; totals count only the correction", async () => {
    const t = await recordTransaction(db, a1, base({ amount: "80000", occurredOn: "2026-11-10" }));
    await verifyTransaction(db, a2, t.id);
    await expect(
      requestAdjustment(db, a1, t.id, { amount: "80000", reason: "Typo in amount" }),
    ).rejects.toThrow(/same/);
    const adj = await requestAdjustment(db, a1, t.id, {
      amount: "75000",
      reason: "Client paid 75 000, not 80 000",
    });
    await expect(
      requestAdjustment(db, a2, t.id, { amount: "70000", reason: "Another correction" }),
    ).rejects.toThrow(/already waiting/);
    expect((await db.transaction.findUniqueOrThrow({ where: { id: t.id } })).status).toBe(
      "VERIFIED",
    ); // until the correction is verified
    await verifyTransaction(db, a2, adj.id);
    const orig = await db.transaction.findUniqueOrThrow({ where: { id: t.id } });
    expect(orig.status).toBe("ADJUSTED");
    expect(orig.amount.toFixed(0)).toBe("80000"); // never edited
    await expect(
      requestAdjustment(db, a1, t.id, { amount: "1", reason: "Adjust an adjusted record" }),
    ).rejects.toThrow(/Only verified/);

    const nov = await report(db, a1, {
      from: "2026-11-01",
      to: "2026-11-30",
      business: biz.id,
      page: 1,
    });
    expect(nov.totals.income).toBe(75000);
  });
});

describe("dashboard and reports are computed from the ledger (spec §26)", () => {
  it("income, expenses, net, pending and breakdowns match the rows", async () => {
    const d = await dashboard(db, a1, {
      from: "2026-12-01",
      to: "2026-12-31",
      business: biz.id,
      page: 1,
    });
    // December, this business: income 50 000 verified (+ cancelled/pending ignored), expense 12 500, pending 45 000 (housing row).
    expect(d.income).toBe(50000);
    expect(d.expense).toBe(12500);
    expect(d.net).toBe(37500);
    expect(d.pendingCount).toBe(1);
    expect(d.pendingAmount).toBe(45000);
    expect(d.expenseByCategory).toEqual([{ label: `Fuel ${tag}`, value: 12500 }]);
    expect(d.months).toHaveLength(6);
  });

  it("CSV export quotes everything and neutralises spreadsheet formulas", async () => {
    await recordTransaction(
      db,
      a1,
      base({ party: '=HYPERLINK("http://evil")', paymentReference: 'MTN "42"', amount: "1000" }),
    );
    const r = await report(db, a1, { business: biz.id, page: 1 });
    const csv = reportCsv(r.rows);
    expect(csv.startsWith('﻿"Reference"')).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""http://evil"")"`);
    expect(csv).toContain(`"MTN ""42"""`);
    await expect(
      report(db, userActor(randomUUID(), [["HOUSING", "HOUSING_ADMIN"]]), { page: 1 }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("comments and planning (spec §24, §27)", () => {
  it("comments stay attached to the record; only management admins comment", async () => {
    const t = await recordTransaction(db, a1, base({ amount: "3000" }));
    await addComment(db, a1, {
      targetType: "TRANSACTION",
      targetId: t.id,
      body: "Why is this still pending?",
    });
    await addComment(db, a2, {
      targetType: "TRANSACTION",
      targetId: t.id,
      body: "Checking the MTN statement now.",
    });
    const cs = await listComments(db, a1, "TRANSACTION", t.id);
    expect(cs.map((c) => c.authorLabel)).toEqual(["Kossi Agbo", "Afiavi Houngbo"]);
    await expect(
      addComment(db, userActor(randomUUID(), [["HOUSING", "EVENT_CREATOR"]]), {
        targetType: "TRANSACTION",
        targetId: t.id,
        body: "hi",
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("tasks move between statuses; closed tasks only reopen to backlog", async () => {
    const assignee = a2.kind === "user" ? a2.userId : "";
    const task = await createTask(db, a1, {
      title: `Test restore ${tag}`,
      priority: "HIGH",
      assigneeId: assignee,
      dueDate: "2026-12-20",
    });
    await moveTask(db, a1, task.id, "IN_PROGRESS");
    await moveTask(db, a2, task.id, "COMPLETED");
    expect(
      (await db.task.findUniqueOrThrow({ where: { id: task.id } })).completedAt,
    ).not.toBeNull();
    await expect(moveTask(db, a1, task.id, "IN_PROGRESS")).rejects.toBeInstanceOf(OpsError);
    await moveTask(db, a1, task.id, "BACKLOG");
    await expect(
      createTask(db, a1, {
        title: "Assign to outsider",
        priority: "LOW",
        assigneeId: randomUUID(),
      }),
    ).rejects.toThrow(/TG Management admin/);
  });
});

describe("housing snapshot (occupancy and overdue rent through a contract)", () => {
  it("TG Housing publishes; TG Management stores it; the dashboard shows it", async () => {
    const { tenancy } = await createActiveTenancy(db, { rent: "55000" });
    await db.tenancy.update({
      where: { id: tenancy.id },
      data: { nextDueDate: new Date("2026-11-01") },
    });
    await housingSnapshot(db, new Date("2026-12-09T10:00:00Z"));
    await housingSnapshot(db, new Date("2026-12-09T10:00:30Z")); // same minute: no duplicate
    await deliverAll();
    const snaps = await db.housingSnapshot.findMany({
      where: { capturedAt: new Date("2026-12-09T10:00:00Z") },
    });
    expect(snaps).toHaveLength(1);
    const p = snaps[0]!.payload as {
      overdue: { tenancyId: string; rent: { amount: string } }[];
      units: { total: number; occupied: number };
    };
    expect(p.overdue.find((o) => o.tenancyId === tenancy.id)?.rent.amount).toBe("55000.00");
    expect(p.units.total).toBeGreaterThan(0);
    const d = await dashboard(db, a1, { page: 1 });
    expect(d.housing?.overdue.length).toBeGreaterThanOrEqual(1);
  });
});

describe("audit trail viewer (spec §25)", () => {
  it("admins can filter it; nobody else can open it", async () => {
    const r = await listAudit(db, a1, { app: "MANAGEMENT", action: "transaction.verified" });
    expect(r.rows.length).toBeGreaterThan(0);
    expect(r.rows.every((x) => x.action.includes("transaction.verified"))).toBe(true);
    await expect(
      listAudit(db, userActor(randomUUID(), [["HOUSING", "TENANT"]]), {}),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
