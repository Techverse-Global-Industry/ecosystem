/**
 * Naira payments end to end (D-071): a TG Management admin sets the rate →
 * TechVerse and TG Housing receive it → a customer and a tenant pay in naira →
 * TG Management sees the FCFA amount owed plus the naira sent and the rate.
 */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type Db } from "@techverse/platform-db";
import { nairaRate, startOrder, submitOrderPayment } from "@techverse/domain-catalog";
import { currentRate, setExchangeRate, verifyTransaction } from "@techverse/domain-ledger";
import { housingNairaRate, submitManualRentPayment } from "@techverse/domain-tenancy";
import { createActiveTenancy, createUser, testDatabaseUrl, userActor } from "@techverse/testing";
import { deliverOutbox } from "../jobs/deliver-outbox.ts";

let db: Db;
const quiet = { logger: { info() {}, warn() {}, error() {} } };
const deliverAll = async () => {
  for (let i = 0; i < 5; i++) if ((await deliverOutbox(db, quiet)).claimed === 0) return;
};
const tag = randomUUID().slice(0, 6);
const evidence = () => [
  { storageKey: `evidence/${randomUUID()}.png`, contentType: "image/png", sizeBytes: 2048 },
];
const admin = (id = randomUUID()) =>
  userActor(id, [["MANAGEMENT", "MANAGEMENT_ADMIN"]], { label: `Admin ${id.slice(0, 4)}` });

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
});
afterAll(() => db.$disconnect());

describe("naira payments (D-071)", () => {
  it("shares the admin's rate with both sites, newest wins, history kept", async () => {
    const a = admin();
    await expect(setExchangeRate(db, a, { rate: "0" })).rejects.toThrow();
    await expect(
      setExchangeRate(db, userActor(randomUUID(), [["HOUSING", "HOUSING_ADMIN"]]), { rate: "2" }),
    ).rejects.toThrow(/not allowed/);
    await setExchangeRate(db, a, { rate: "2.5", note: "first" });
    await setExchangeRate(db, a, { rate: "2.65", note: "Monday rate" });
    await deliverAll();
    expect((await nairaRate(db))?.rate).toBe("2.650000");
    expect((await housingNairaRate(db))?.rate).toBe("2.650000");
    const { latest, history } = await currentRate(db, a);
    expect(latest?.rate.toFixed(2)).toBe("2.65");
    expect(history.length).toBeGreaterThanOrEqual(2);
    expect(await db.auditLog.count({ where: { action: "exchange_rate.set" } })).toBeGreaterThan(1);
  });

  it("a TechVerse order paid in naira must cover the FCFA price; the ledger records both", async () => {
    await setExchangeRate(db, admin(), { rate: "2.65" });
    await deliverAll();
    const dept = await db.department.create({ data: { name: `Naira dept ${tag}` } });
    const cat = await db.projectCategory.create({
      data: { name: `Naira cat ${tag}`, slug: `naira-${tag}` },
    });
    const project = await db.project.create({
      data: {
        code: `N-${tag}`,
        slug: `naira-${tag}`,
        title: `Naira project ${tag}`,
        description: "Learning resource.",
        departmentId: dept.id,
        categoryId: cat.id,
        level: "BSC",
        price: "15000",
        status: "AVAILABLE",
      },
    });
    const u = await createUser(db);
    await db.roleMembership.create({ data: { userId: u.id, app: "TECHVERSE", role: "CUSTOMER" } });
    const buyer = userActor(u.id, [["TECHVERSE", "CUSTOMER"]], { label: u.displayName });
    const order = await startOrder(db, buyer, project.id);
    const pay = (amount: string) =>
      submitOrderPayment(db, buyer, {
        orderId: order.id,
        method: "BANK_TRANSFER",
        currency: "NGN",
        amount,
        payerReference: "JAIZ-REF-001",
        evidence: evidence(),
      });
    // 15 000 FCFA × 2.65 = ₦39 750: one naira short is refused, with the right amount quoted.
    await expect(pay("39749")).rejects.toThrow(/₦39750/);
    const payment = await pay("39750");
    expect(payment).toMatchObject({ paidCurrency: "NGN", currency: "XOF" });
    expect(payment.amount.toFixed(0)).toBe("15000");
    expect(payment.paidAmount?.toFixed(0)).toBe("39750");
    expect(payment.exchangeRate?.toFixed(2)).toBe("2.65");
    await deliverAll();
    const txn = await db.transaction.findFirstOrThrow({ where: { sourceRecordId: payment.id } });
    expect(txn.amount.toFixed(0)).toBe("15000");
    expect(txn).toMatchObject({ currency: "XOF", foreignCurrency: "NGN" });
    expect(txn.foreignAmount?.toFixed(0)).toBe("39750");
    // Verification works as for FCFA payments.
    await verifyTransaction(db, admin(), txn.id);
    await deliverAll();
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PAID");
  });

  it("rent paid in naira covers the months chosen; too little is refused", async () => {
    await setExchangeRate(db, admin(), { rate: "2.65" });
    await deliverAll();
    const { user, tenancy } = await createActiveTenancy(db, { rent: "45000" });
    const tenant = userActor(user.id, [["HOUSING", "TENANT"]], { label: user.displayName });
    const pay = (paidAmount?: string) =>
      submitManualRentPayment(db, tenant, {
        tenancyId: tenancy.id,
        months: 2,
        currency: "NGN",
        paidAmount,
        paidAt: new Date(),
        method: "BANK_TRANSFER",
        payerReference: "JAIZ-RENT-1",
        evidence: evidence(),
      });
    // 2 × 45 000 = 90 000 FCFA × 2.65 = ₦238 500.
    await expect(pay()).rejects.toMatchObject({ code: "AMOUNT_MISMATCH" });
    await expect(pay("238499")).rejects.toThrow(/₦238500/);
    const p = await pay("238500");
    expect(p.amount.toFixed(0)).toBe("90000");
    expect(p).toMatchObject({ paidCurrency: "NGN" });
    await deliverAll();
    const txn = await db.transaction.findFirstOrThrow({ where: { sourceRecordId: p.id } });
    expect(txn.foreignAmount?.toFixed(0)).toBe("238500");
  });

  it("the apps' database roles can't change the rate history", async () => {
    const row = await db.exchangeRate.findFirstOrThrow();
    // The test DB user is the owner; check the grants instead.
    const grants = await db.$queryRaw<{ grantee: string; privilege_type: string }[]>`
      SELECT grantee, privilege_type FROM information_schema.role_table_grants
      WHERE table_schema = 'management' AND table_name = 'ExchangeRate'
        AND grantee IN ('tv_app_management', 'tv_worker')`;
    expect(grants.map((g) => g.privilege_type)).not.toContain("UPDATE");
    expect(grants.map((g) => g.privilege_type)).not.toContain("DELETE");
    expect(row.rate.toNumber()).toBeGreaterThan(0);
  });
});
