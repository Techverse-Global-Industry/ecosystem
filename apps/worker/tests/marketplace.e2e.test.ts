/**
 * Spec §44 A end to end, against real PostgreSQL:
 * search → order → manual payment + evidence → TG Management pending transaction
 * → admin verifies → entitlement + receipt in TechVerse → receipt linked in
 * TG Management → secure download. Plus rejection, resubmission and abuse cases.
 */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type Db } from "@techverse/platform-db";
import { ForbiddenError } from "@techverse/platform-auth";
import {
  authorizeDownload,
  getProjectForViewer,
  searchCatalog,
  startOrder,
  submitOrderPayment,
  listMyOrders,
  CatalogError,
} from "@techverse/domain-catalog";
import { rejectTransaction, verifyTransaction, LedgerError } from "@techverse/domain-ledger";
import { createUser, testDatabaseUrl, userActor, publicActor } from "@techverse/testing";
import { deliverOutbox } from "../jobs/deliver-outbox.ts";

let db: Db;
const quiet = { logger: { info() {}, warn() {}, error() {} } };
const deliverAll = async () => {
  for (let i = 0; i < 5; i++) if ((await deliverOutbox(db, quiet)).claimed === 0) return;
};

let projectId: string;
let projectSlug: string;
let fileId: string;
let admin: ReturnType<typeof userActor>;
let department: string;
const tag = randomUUID().slice(0, 6);

async function customer() {
  const u = await createUser(db, { displayName: `Student ${randomUUID().slice(0, 4)}` });
  await db.roleMembership.create({ data: { userId: u.id, app: "TECHVERSE", role: "CUSTOMER" } });
  return { user: u, actor: userActor(u.id, [["TECHVERSE", "CUSTOMER"]], { label: u.displayName }) };
}

const evidence = () => [
  {
    storageKey: `evidence/techverse/2026/${randomUUID()}.png`,
    contentType: "image/png",
    sizeBytes: 2048,
  },
];

beforeAll(async () => {
  db = createDb(testDatabaseUrl());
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
  const dept = await db.department.create({ data: { name: `Computer Science ${tag}` } });
  department = dept.id;
  const cat = await db.projectCategory.create({
    data: { name: `Templates ${tag}`, slug: `templates-${tag}` },
  });
  const base = {
    departmentId: dept.id,
    categoryId: cat.id,
    description: "Learning resource for study.",
    tags: ["web", tag],
    level: "BSC" as const,
    currency: "XOF",
  };
  const p = await db.project.create({
    data: {
      ...base,
      code: `T-${tag}-1`,
      slug: `hostel-system-${tag}`,
      title: `Hostel management system ${tag}`,
      price: "15000",
      status: "AVAILABLE",
    },
  });
  await db.project.create({
    data: {
      ...base,
      code: `T-${tag}-2`,
      slug: `draft-${tag}`,
      title: `Secret draft ${tag}`,
      price: "9000",
      status: "DRAFT",
    },
  });
  await db.project.create({
    data: {
      ...base,
      code: `T-${tag}-3`,
      slug: `msc-${tag}`,
      title: `Churn dataset ${tag}`,
      price: "40000",
      status: "AVAILABLE",
      level: "MSC",
    },
  });
  projectId = p.id;
  projectSlug = p.slug;
  fileId = (
    await db.projectFile.create({
      data: {
        projectId: p.id,
        fileName: "hostel-system.zip",
        storageKey: `projects/files/2026/${randomUUID()}.zip`,
        contentType: "application/zip",
        sizeBytes: 1024n,
      },
    })
  ).id;
  const a = await createUser(db, { displayName: "Kossi Agbo" });
  admin = userActor(a.id, [["MANAGEMENT", "MANAGEMENT_ADMIN"]], { label: "Kossi Agbo" });
});
afterAll(() => db.$disconnect());

describe("search and filters", () => {
  const search = (params: Record<string, string>, actor = publicActor) =>
    searchCatalog(db, actor, { ...params, q: [params.q, tag].filter(Boolean).join(" ") });

  it("finds by title words and tags; never shows drafts to the public", async () => {
    const r = await search({});
    expect(r.items.map((i) => i.slug).sort()).toEqual([`hostel-system-${tag}`, `msc-${tag}`]);
    expect((await search({ q: "hostel" })).total).toBe(1);
    expect((await search({ q: "secret" })).total).toBe(0);
  });
  it("filters by level, department and price range", async () => {
    expect((await search({ level: "MSC" })).items.map((i) => i.slug)).toEqual([`msc-${tag}`]);
    expect((await search({ department })).total).toBe(2);
    expect((await search({ maxPrice: "20000" })).items.map((i) => i.slug)).toEqual([
      `hostel-system-${tag}`,
    ]);
    expect((await search({ minPrice: "20000" })).items.map((i) => i.slug)).toEqual([`msc-${tag}`]);
  });
  it("ignores garbage parameters instead of failing", async () => {
    const r = await search({
      level: "NOPE",
      department: "x'; drop table",
      page: "-4",
      sort: "evil",
    });
    expect(r.page).toBe(1);
    expect(r.total).toBe(2);
  });
  it("a draft's detail page is invisible to the public", async () => {
    expect(await getProjectForViewer(db, publicActor, `draft-${tag}`)).toBeNull();
  });
});

describe("purchase → verification → entitlement → download", () => {
  it("runs the whole flow and records it in TG Management", async () => {
    const { user, actor } = await customer();

    // Not owned yet: no download.
    expect(await authorizeDownload(db, actor, fileId, null)).toBeNull();

    const order = await startOrder(db, actor, projectId);
    expect(order.status).toBe("PENDING_PAYMENT");
    expect(order.amount.toFixed(0)).toBe("15000");
    expect((await startOrder(db, actor, projectId)).id).toBe(order.id); // resumes, no duplicate order

    const payment = await submitOrderPayment(db, actor, {
      orderId: order.id,
      method: "MOBILE_MONEY",
      amount: "15000",
      payerReference: "MTN-445566",
      evidence: evidence(),
    });
    expect(payment.status).toBe("PENDING_VERIFICATION");
    // Evidence alone grants nothing.
    expect(await authorizeDownload(db, actor, fileId, null)).toBeNull();

    await deliverAll();
    const txn = await db.transaction.findFirstOrThrow({
      where: { sourceSystem: "TECHVERSE", sourceRecordId: payment.id },
      include: { businessEntity: true, category: true, evidence: true },
    });
    expect(txn).toMatchObject({ status: "PENDING_VERIFICATION", direction: "INCOME" });
    expect(txn.businessEntity.code).toBe("TVG");
    expect(txn.category.slug).toBe("project-sales");
    expect(txn.evidence).toHaveLength(1);

    await verifyTransaction(db, admin, txn.id);
    await deliverAll();

    const paid = await db.order.findUniqueOrThrow({
      where: { id: order.id },
      include: { payments: true, receipt: true, entitlement: true },
    });
    expect(paid.status).toBe("PAID");
    expect(paid.payments[0]!.status).toBe("VERIFIED");
    expect(paid.payments[0]!.verifiedById).toBe(admin.kind === "user" ? admin.userId : null);
    expect(paid.entitlement?.customerId).toBe(user.id);
    expect(paid.receipt?.receiptNumber).toMatch(/^TV-RCT-\d{4}-\d{6}$/);

    const ref = await db.receiptReference.findUniqueOrThrow({
      where: { receiptNumber: paid.receipt!.receiptNumber },
    });
    expect(ref.transactionId).toBe(txn.id);
    expect(ref.issuedBy).toBe("TECHVERSE");

    const note = await db.notification.findFirst({
      where: { recipientUserId: user.id, type: "catalog.payment.verified" },
    });
    expect(note?.status).toBe("DELIVERED");

    // Now — and only now — the download is authorized and logged.
    const dl = await authorizeDownload(db, actor, fileId, "203.0.113.7");
    expect(dl?.fileName).toBe("hostel-system.zip");
    expect(await db.downloadLog.count({ where: { entitlementId: paid.entitlement!.id } })).toBe(1);

    // Already owned: can't buy again.
    await expect(startOrder(db, actor, projectId)).rejects.toMatchObject({ code: "ALREADY_OWNED" });
    const view = await getProjectForViewer(db, actor, projectSlug);
    expect(view).toMatchObject({ owned: true, canBuy: false });
    expect((await listMyOrders(db, actor))[0]!.receipt?.receiptNumber).toBe(
      paid.receipt!.receiptNumber,
    );

    // Verifying twice is refused; redelivering the event changes nothing.
    await expect(verifyTransaction(db, admin, txn.id)).rejects.toBeInstanceOf(LedgerError);
    const verifiedEvent = await db.outboxEvent.findUniqueOrThrow({
      where: { idempotencyKey: `payment.verified:${payment.id}` },
    });
    await db.outboxEvent.update({
      where: { id: verifiedEvent.id },
      data: { status: "PENDING", nextAttemptAt: new Date(0) },
    });
    await deliverAll();
    expect(await db.tvReceipt.count({ where: { orderId: order.id } })).toBe(1);
    expect(await db.entitlement.count({ where: { orderId: order.id } })).toBe(1);
  });

  it("other people never get the file — not another customer, not the public", async () => {
    const { actor: other } = await customer();
    expect(await authorizeDownload(db, other, fileId, null)).toBeNull();
    expect(await authorizeDownload(db, publicActor, fileId, null)).toBeNull();
  });
});

describe("rejection and resubmission", () => {
  it("rejected evidence returns the order for a new payment, with the reason; a later verification succeeds", async () => {
    const { user, actor } = await customer();
    const order = await startOrder(db, actor, projectId);
    const first = await submitOrderPayment(db, actor, {
      orderId: order.id,
      method: "MOBILE_MONEY",
      amount: "15000",
      payerReference: "MTN-000001",
      evidence: evidence(),
    });
    await deliverAll();
    const t1 = await db.transaction.findFirstOrThrow({ where: { sourceRecordId: first.id } });
    await expect(rejectTransaction(db, admin, t1.id, "no")).rejects.toThrow(/reason/);
    await rejectTransaction(db, admin, t1.id, "No matching payment on the MTN statement");
    await deliverAll();

    const after = await db.order.findUniqueOrThrow({
      where: { id: order.id },
      include: { payments: true },
    });
    expect(after.status).toBe("PENDING_PAYMENT");
    expect(after.payments[0]).toMatchObject({
      status: "REJECTED",
      rejectionReason: "No matching payment on the MTN statement",
    });
    expect(
      await db.notification.count({
        where: { recipientUserId: user.id, type: "catalog.payment.rejected" },
      }),
    ).toBe(1);
    expect(await authorizeDownload(db, actor, fileId, null)).toBeNull();

    const second = await submitOrderPayment(db, actor, {
      orderId: order.id,
      method: "MOBILE_MONEY",
      amount: "15000",
      payerReference: "MTN-000002",
      evidence: evidence(),
    });
    await deliverAll();
    const t2 = await db.transaction.findFirstOrThrow({ where: { sourceRecordId: second.id } });
    await verifyTransaction(db, admin, t2.id);
    await deliverAll();
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PAID");
  });
});

describe("abuse cases", () => {
  it("refuses a payment for a different amount", async () => {
    const { actor } = await customer();
    const order = await startOrder(db, actor, projectId);
    await expect(
      submitOrderPayment(db, actor, {
        orderId: order.id,
        method: "MOBILE_MONEY",
        amount: "1500",
        payerReference: "MTN-123456",
        evidence: evidence(),
      }),
    ).rejects.toMatchObject({ code: "AMOUNT_MISMATCH" });
    expect(await db.projectPayment.count({ where: { orderId: order.id } })).toBe(0);
  });
  it("refuses a payment without evidence or reference", async () => {
    const { actor } = await customer();
    const order = await startOrder(db, actor, projectId);
    await expect(
      submitOrderPayment(db, actor, {
        orderId: order.id,
        method: "MOBILE_MONEY",
        amount: "15000",
        payerReference: "MTN-1",
        evidence: [],
      }),
    ).rejects.toThrow();
  });
  it("refuses paying into someone else's order", async () => {
    const { actor: owner } = await customer();
    const { actor: intruder } = await customer();
    const order = await startOrder(db, owner, projectId);
    await expect(
      submitOrderPayment(db, intruder, {
        orderId: order.id,
        method: "MOBILE_MONEY",
        amount: "15000",
        payerReference: "MTN-999999",
        evidence: evidence(),
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
  it("refuses a second payment while one is pending", async () => {
    const { actor } = await customer();
    const order = await startOrder(db, actor, projectId);
    await submitOrderPayment(db, actor, {
      orderId: order.id,
      method: "MOBILE_MONEY",
      amount: "15000",
      payerReference: "MTN-111111",
      evidence: evidence(),
    });
    await expect(
      submitOrderPayment(db, actor, {
        orderId: order.id,
        method: "MOBILE_MONEY",
        amount: "15000",
        payerReference: "MTN-222222",
        evidence: evidence(),
      }),
    ).rejects.toBeInstanceOf(CatalogError);
  });
  it("the public and non-customers cannot order", async () => {
    await expect(startOrder(db, publicActor, projectId)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      startOrder(db, userActor(randomUUID(), [["HOUSING", "TENANT"]]), projectId),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
  it("an admin without 2FA, or a housing admin, cannot verify", async () => {
    const { actor } = await customer();
    const order = await startOrder(db, actor, projectId);
    const p = await submitOrderPayment(db, actor, {
      orderId: order.id,
      method: "MOBILE_MONEY",
      amount: "15000",
      payerReference: "MTN-333333",
      evidence: evidence(),
    });
    await deliverAll();
    const txn = await db.transaction.findFirstOrThrow({ where: { sourceRecordId: p.id } });
    const no2fa = userActor(randomUUID(), [["MANAGEMENT", "MANAGEMENT_ADMIN"]], {
      twoFactorVerified: false,
    });
    const housing = userActor(randomUUID(), [["HOUSING", "HOUSING_ADMIN"]]);
    await expect(verifyTransaction(db, no2fa, txn.id)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(verifyTransaction(db, housing, txn.id)).rejects.toBeInstanceOf(ForbiddenError);
    expect((await db.transaction.findUniqueOrThrow({ where: { id: txn.id } })).status).toBe(
      "PENDING_VERIFICATION",
    );
  });
});
