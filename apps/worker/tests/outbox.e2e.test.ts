/**
 * End-to-end: TG Housing writes a rent payment + `payment.submitted` in one
 * transaction → the worker delivers it once → TG Management has exactly one
 * Pending Verification transaction → a duplicate delivery is ignored.
 * Runs against a real PostgreSQL 17 with all migrations applied.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type Db } from "@techverse/platform-db";
import { enqueue, deliverPending, type Consumer } from "@techverse/platform-outbox";
import { submitManualRentPayment } from "@techverse/domain-tenancy";
import { createActiveTenancy, testDatabaseUrl, userActor } from "@techverse/testing";
import { deliverOutbox } from "../jobs/deliver-outbox.ts";

let db: Db;
const quiet = { logger: { info() {}, warn() {}, error() {} } };

beforeAll(async () => {
  db = createDb(testDatabaseUrl());
  // Reference data the ledger consumer relies on (normally from the seed).
  for (const [code, name] of [
    ["TGH", "TG Housing"],
    ["TVG", "TechVerse Global"],
  ] as const) {
    await db.businessEntity.upsert({ where: { code }, create: { code, name }, update: {} });
  }
  for (const [slug, name] of [
    ["rent", "Rent"],
    ["project-sales", "Project/resource sales"],
  ] as const) {
    await db.transactionCategory.upsert({
      where: { slug },
      create: { slug, name, direction: "INCOME" },
      update: {},
    });
  }
});

afterAll(async () => {
  await db.$disconnect();
});

async function submitPayment(amount = "45000") {
  const { user, tenancy } = await createActiveTenancy(db);
  const tenant = userActor(user.id, [["HOUSING", "TENANT"]], { label: user.displayName });
  const payment = await submitManualRentPayment(db, tenant, {
    tenancyId: tenancy.id,
    amount,
    paidAt: new Date("2026-12-02T10:00:00Z"),
    periodStart: "2026-12-01",
    periodEnd: "2026-12-31",
    method: "MOBILE_MONEY",
    payerReference: "MOMO-TEST-001",
    evidence: [
      {
        storageKey: `evidence/${tenancy.id}/receipt.jpg`,
        contentType: "image/jpeg",
        sizeBytes: 120_000,
      },
    ],
  });
  return { payment, tenancy, user };
}

const txFor = (paymentId: string) =>
  db.transaction.findMany({
    where: { sourceSystem: "HOUSING", sourceRecordId: paymentId },
    include: { evidence: true },
  });

describe("outbox: TG Housing → worker → TG Management", () => {
  it("writes the payment and its event in one transaction, then delivers exactly once", async () => {
    const { payment } = await submitPayment("45000");

    const events = await db.outboxEvent.findMany({
      where: { idempotencyKey: `payment.submitted:${payment.id}` },
    });
    expect(events).toHaveLength(1);
    expect(events[0]!.status).toBe("PENDING");
    expect(await txFor(payment.id)).toHaveLength(0); // nothing in Management until delivery

    const first = await deliverOutbox(db, quiet);
    expect(first.delivered).toBeGreaterThanOrEqual(1);

    const txns = await txFor(payment.id);
    expect(txns).toHaveLength(1);
    expect(txns[0]!.status).toBe("PENDING_VERIFICATION");
    expect(txns[0]!.direction).toBe("INCOME");
    expect(txns[0]!.amount.toFixed(2)).toBe("45000.00");
    expect(txns[0]!.sourceEventId).toBe(events[0]!.id);
    expect(txns[0]!.evidence).toHaveLength(1);
    expect(txns[0]!.reference).toMatch(/^TGM-TXN-\d{4}-\d{6}$/);

    const delivered = await db.outboxEvent.findUniqueOrThrow({ where: { id: events[0]!.id } });
    expect(delivered.status).toBe("DELIVERED");

    // Running the worker again finds nothing to do.
    const second = await deliverOutbox(db, quiet);
    expect(second.claimed).toBe(0);
    expect(await txFor(payment.id)).toHaveLength(1);
  });

  it("ignores a duplicate delivery of the same event", async () => {
    const { payment } = await submitPayment("30000");
    await deliverOutbox(db, quiet);
    const event = await db.outboxEvent.findUniqueOrThrow({
      where: { idempotencyKey: `payment.submitted:${payment.id}` },
    });

    // Simulate at-least-once redelivery (e.g. a lost acknowledgement).
    await db.outboxEvent.update({
      where: { id: event.id },
      data: { status: "PENDING", nextAttemptAt: new Date(0) },
    });
    const redelivery = await deliverOutbox(db, quiet);

    expect(redelivery.duplicatesSkipped).toBe(1);
    expect(await txFor(payment.id)).toHaveLength(1);
    const processed = await db.processedEvent.findMany({ where: { eventId: event.id } });
    expect(processed).toHaveLength(1);
  });

  it("writes no event when the business transaction rolls back", async () => {
    const key = `test.rollback:${crypto.randomUUID()}`;
    await expect(
      db.$transaction(async (tx) => {
        await enqueue(tx, {
          type: "event.approved",
          version: 1,
          sourceApp: "HOUSING",
          idempotencyKey: key,
          payload: {
            eventId: crypto.randomUUID(),
            slug: "rollback",
            title: "Rollback",
            organizer: "Test",
            startsAt: "2026-12-20T18:00:00.000Z",
            endsAt: null,
            location: "Cotonou",
            description: "",
            flyerKey: null,
            registrationUrl: null,
            approvedBy: { userId: null, label: "test" },
            approvedAt: "2026-12-08T10:00:00.000Z",
          },
        });
        throw new Error("business step failed");
      }),
    ).rejects.toThrow("business step failed");
    expect(await db.outboxEvent.count({ where: { idempotencyKey: key } })).toBe(0);
  });

  it("does not record a payment or event when the actor is not the tenant", async () => {
    const { tenancy } = await createActiveTenancy(db);
    const stranger = userActor(crypto.randomUUID(), [["HOUSING", "TENANT"]]);
    await expect(
      submitManualRentPayment(db, stranger, {
        tenancyId: tenancy.id,
        amount: "1000",
        paidAt: new Date(),
        periodStart: "2026-12-01",
        periodEnd: "2026-12-31",
        method: "CASH",
        payerReference: null,
        evidence: [],
      }),
    ).rejects.toThrow(/own tenancy/);
    expect(await db.rentPayment.count({ where: { tenancyId: tenancy.id } })).toBe(0);
  });

  it("retries a failing consumer with backoff and rolls back its partial work", async () => {
    const { payment } = await submitPayment("12000");
    const key = `payment.submitted:${payment.id}`;
    const failing: Consumer = {
      name: "test.always-fails",
      handles: ["payment.submitted"],
      async handle() {
        throw new Error("downstream unavailable");
      },
    };
    const report = await deliverPending(db, [failing], quiet);
    expect(report.retried).toBeGreaterThanOrEqual(1);
    const row = await db.outboxEvent.findUniqueOrThrow({ where: { idempotencyKey: key } });
    expect(row.status).toBe("PENDING");
    expect(row.attempts).toBe(1);
    expect(row.lastError).toContain("downstream unavailable");
    expect(row.nextAttemptAt.getTime()).toBeGreaterThan(Date.now());
    // The failed consumer's inbox row rolled back with it.
    expect(
      await db.processedEvent.count({ where: { consumer: "test.always-fails", eventId: row.id } }),
    ).toBe(0);

    // Once due again, the real consumer delivers it.
    await db.outboxEvent.update({ where: { id: row.id }, data: { nextAttemptAt: new Date(0) } });
    await deliverOutbox(db, quiet);
    expect(await txFor(payment.id)).toHaveLength(1);
  });

  it("delivers once even with two workers running at the same time", async () => {
    const { payment } = await submitPayment("20000");
    const [a, b] = await Promise.all([deliverOutbox(db, quiet), deliverOutbox(db, quiet)]);
    expect(a.delivered + b.delivered).toBeGreaterThanOrEqual(1);
    expect(await txFor(payment.id)).toHaveLength(1);
  });
});
