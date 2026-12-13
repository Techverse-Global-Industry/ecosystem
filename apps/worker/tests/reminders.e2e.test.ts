/**
 * Rent reminders end to end (spec §16, §42 "reminders can be scheduled"):
 * the worker job sends each stage once per due date, skips tenants with a
 * payment awaiting verification, logs every notification, and the tenant
 * and housing admins see them.
 */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ForbiddenError } from "@techverse/platform-auth";
import { createDb, type Db } from "@techverse/platform-db";
import { getTenantDashboard, listRentReminderLog } from "@techverse/domain-tenancy";
import { createActiveTenancy, testDatabaseUrl, userActor } from "@techverse/testing";
import { rentReminders } from "../jobs/rent-reminders.ts";

let db: Db;
let t: Awaited<ReturnType<typeof createActiveTenancy>>;
/** 10:00 in Benin on the given day. */
const at = (d: string) => new Date(`${d}T09:00:00Z`);
const reminders = () =>
  db.notification.findMany({
    where: { relatedType: "Tenancy", relatedId: t.tenancy.id },
    orderBy: { scheduledFor: "asc" },
  });

beforeAll(async () => {
  db = createDb(testDatabaseUrl());
  t = await createActiveTenancy(db, { rent: "75000" });
  // This tenant reads in English; a French reader is checked below (D-068).
  await db.user.update({ where: { id: t.user.id }, data: { locale: "en" } });
  await db.tenancy.update({
    where: { id: t.tenancy.id },
    data: { nextDueDate: new Date("2027-03-15") },
  });
});
afterAll(() => db.$disconnect());

describe("rent reminders", () => {
  it("nothing before 08:00 Benin time or more than 10 days ahead", async () => {
    expect((await rentReminders(db, new Date("2027-03-05T05:00:00Z"))).tooEarlyInDay).toBe(true);
    await rentReminders(db, at("2027-03-04"));
    expect(await reminders()).toHaveLength(0);
  });

  it("sends the 10-day reminder once, even when the job runs again or twice at once", async () => {
    await rentReminders(db, at("2027-03-05"));
    await Promise.all([rentReminders(db, at("2027-03-05")), rentReminders(db, at("2027-03-06"))]);
    const rows = await reminders();
    expect(rows.map((r) => r.type)).toEqual(["rent.reminder.d10"]);
    expect(rows[0]).toMatchObject({
      app: "HOUSING",
      channel: "IN_APP",
      recipientUserId: t.user.id,
      status: "DELIVERED",
      deliveryResult: "in-app",
      title: "Rent due in 10 days",
    });
    expect(rows[0]!.body).toContain("75 000 F");
  });

  it("writes the reminder in the tenant's language (French when they chose it or never chose)", async () => {
    const fr = await createActiveTenancy(db, { rent: "50000" });
    await db.tenancy.update({
      where: { id: fr.tenancy.id },
      data: { nextDueDate: new Date("2027-03-15") },
    });
    await rentReminders(db, at("2027-03-05"));
    const [row] = await db.notification.findMany({
      where: { relatedType: "Tenancy", relatedId: fr.tenancy.id },
    });
    expect(row?.title).toBe("Loyer dû dans 10 jours");
    expect(row?.body).toContain("50 000 F");
    expect(row?.body).toContain("15 mars");
  });

  it("after a missed day it sends the current stage, not a burst of old ones", async () => {
    await rentReminders(db, at("2027-03-12")); // 5-day day (10 Mar) was missed
    expect((await reminders()).map((r) => r.type)).toEqual([
      "rent.reminder.d10",
      "rent.reminder.d3",
    ]);
  });

  it("is quiet while a payment is awaiting verification, and resumes if it is rejected", async () => {
    const pay = await db.rentPayment.create({
      data: {
        reference: `TGH-PAY-TEST-${randomUUID().slice(0, 8)}`,
        tenancyId: t.tenancy.id,
        periodStart: new Date("2027-03-15"),
        periodEnd: new Date("2027-04-14"),
        amount: "75000",
        paidAt: new Date("2027-03-14T10:00:00Z"),
        method: "MOBILE_MONEY",
        payerReference: "MP270314.1200.A1",
        submittedById: t.user.id,
      },
    });
    const run = await rentReminders(db, at("2027-03-15"));
    expect(run.skippedPendingPayment).toBeGreaterThanOrEqual(1);
    expect(await reminders()).toHaveLength(2);

    await db.rentPayment.update({ where: { id: pay.id }, data: { status: "REJECTED" } });
    await rentReminders(db, at("2027-03-17"));
    await rentReminders(db, at("2027-03-20"));
    const types = (await reminders()).map((r) => r.type);
    expect(types).toEqual(["rent.reminder.d10", "rent.reminder.d3", "rent.reminder.overdue"]);
  });

  it("ended tenancies get nothing", async () => {
    const other = await createActiveTenancy(db);
    await db.tenancy.update({
      where: { id: other.tenancy.id },
      data: { nextDueDate: new Date("2027-03-15"), status: "ENDED" },
    });
    await rentReminders(db, at("2027-03-20")); // the clock only moves forward in this file
    expect(await db.notification.count({ where: { relatedId: other.tenancy.id } })).toBe(0);
  });

  it("the tenant sees them on their dashboard; housing admins see the log; nobody else does", async () => {
    const tenant = userActor(t.user.id, [["HOUSING", "TENANT"]]);
    const dash = await getTenantDashboard(db, tenant);
    expect(dash?.notifications.map((n) => n.title)).toContain("Rent overdue");

    const admin = userActor(randomUUID(), [["HOUSING", "HOUSING_ADMIN"]]);
    const log = await listRentReminderLog(db, admin, 500);
    const mine = log.filter((r) => r.tenancyReference === t.tenancy.reference);
    expect(mine.map((r) => r.stage).sort()).toEqual(["d10", "d3", "overdue"]);
    expect(mine[0]).toMatchObject({ channel: "IN_APP", status: "DELIVERED" });

    for (const actor of [
      tenant,
      userActor(randomUUID(), [["HOUSING", "EVENT_CREATOR"]]),
      userActor(randomUUID(), [["MANAGEMENT", "MANAGEMENT_ADMIN"]]),
      userActor(randomUUID(), [["HOUSING", "HOUSING_ADMIN"]], { twoFactorVerified: false }),
    ])
      await expect(listRentReminderLog(db, actor)).rejects.toBeInstanceOf(ForbiddenError);
  });
});
