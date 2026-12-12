/**
 * TG Housing end to end against real PostgreSQL (spec §44 B, C, D, E):
 * listings stay public-safe, request basket state machine with agent checks,
 * instant room status, QR onboarding gated by verification, rent through
 * TG Management to a receipt, and event creator → approval → TechVerse.
 */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type Db } from "@techverse/platform-db";
import { ForbiddenError } from "@techverse/platform-auth";
import {
  advanceRequest,
  getListing,
  recordAvailabilityCheck,
  searchListings,
  setUnitAvailability,
  submitPropertyRequest,
  PropertyError,
} from "@techverse/domain-property";
import {
  approveOnboarding,
  issueUnitQr,
  resolveQr,
  submitManualRentPayment,
  submitOnboarding,
  getTenantDashboard,
} from "@techverse/domain-tenancy";
import { reviewEvent, saveEventDraft, submitEvent } from "@techverse/domain-events";
import { verifyTransaction, rejectTransaction } from "@techverse/domain-ledger";
import { createUser, publicActor, testDatabaseUrl, userActor } from "@techverse/testing";
import { deliverOutbox } from "../jobs/deliver-outbox.ts";

let db: Db;
const quiet = { logger: { info() {}, warn() {}, error() {} } };
const deliverAll = async () => {
  for (let i = 0; i < 6; i++) if ((await deliverOutbox(db, quiet)).claimed === 0) return;
};
const tag = randomUUID().slice(0, 6);
let housingAdmin: ReturnType<typeof userActor>;
let mgmtAdmin: ReturnType<typeof userActor>;
const props: { id: string; slug: string }[] = [];
let agentId: string;
let msa: { id: string; rooms: string[] };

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
  const ha = await createUser(db, { displayName: "Gloria Akpovi" });
  housingAdmin = userActor(ha.id, [["HOUSING", "HOUSING_ADMIN"]], { label: "Gloria Akpovi" });
  const ma = await createUser(db, { displayName: "Kossi Agbo" });
  mgmtAdmin = userActor(ma.id, [["MANAGEMENT", "MANAGEMENT_ADMIN"]], { label: "Kossi Agbo" });
  agentId = (
    await db.agent.create({
      data: {
        code: `AGT-${tag}`,
        name: "Demo agent",
        phone: "+22901000000",
        notes: "SECRET internal note",
        commissionTerms: "10%",
      },
    })
  ).id;
  const base = {
    description: "Demo listing",
    city: `Cotonou${tag}`,
    currency: "XOF",
    listingStatus: "PUBLISHED" as const,
  };
  for (const [i, p] of [
    {
      title: "Direct flat",
      type: "APARTMENT" as const,
      area: "Fidjrossè",
      price: "150000",
      source: "DIRECT" as const,
      verification: "VERIFIED" as const,
      availability: "AVAILABLE" as const,
    },
    {
      title: "Agent house",
      type: "HOUSE" as const,
      area: "Haie Vive",
      price: "300000",
      source: "AGENT" as const,
      verification: "UNCONFIRMED" as const,
      availability: "PENDING_VERIFICATION" as const,
      addressPrivate: "Behind the pharmacy, gate 4",
    },
    {
      title: "Agent room",
      type: "ROOM_AND_PARLOUR" as const,
      area: "Akpakpa",
      price: "40000",
      source: "AGENT" as const,
      verification: "UNCONFIRMED" as const,
      availability: "PENDING_VERIFICATION" as const,
    },
  ].entries()) {
    const created = await db.property.create({
      data: {
        ...base,
        ...p,
        code: `T${tag}-${i}`,
        slug: `${tag}-${i}`,
        agentLinks: p.source === "AGENT" ? { create: { agentId } } : undefined,
      },
    });
    props.push(created);
  }
  await db.property.create({
    data: {
      ...base,
      title: "Hidden draft",
      type: "LAND",
      area: "Pahou",
      price: "1",
      source: "DIRECT",
      code: `T${tag}-d`,
      slug: `${tag}-draft`,
      listingStatus: "DRAFT",
    },
  });
  const m = await db.property.create({
    data: {
      ...base,
      title: "MSA",
      type: "SERVICE_APARTMENT",
      area: "Fidjrossè",
      price: "60000",
      source: "DIRECT",
      verification: "VERIFIED",
      availability: "AVAILABLE",
      code: `T${tag}-m`,
      slug: `${tag}-msa`,
      isTgControlled: true,
    },
  });
  const rooms = [];
  for (const [i, a] of (["AVAILABLE", "OCCUPIED", "AVAILABLE"] as const).entries())
    rooms.push(
      (
        await db.unit.create({
          data: {
            propertyId: m.id,
            code: `R${tag}-${i}`,
            name: `Room ${i + 1}`,
            price: "60000",
            availability: a,
          },
        })
      ).id,
    );
  msa = { id: m.id, rooms };
});
afterAll(() => db.$disconnect());

describe("listings are public-safe", () => {
  it("search shows only published listings and no internal fields", async () => {
    const r = await searchListings(db, publicActor, { city: `Cotonou${tag}`, availability: "all" });
    expect(r.items.map((i) => i.slug).sort()).toEqual([
      `${tag}-0`,
      `${tag}-1`,
      `${tag}-2`,
      `${tag}-msa`,
    ]);
    const json = JSON.stringify(r.items);
    for (const secret of [
      "SECRET internal note",
      "Behind the pharmacy",
      "10%",
      "addressPrivate",
      "agentLinks",
    ])
      expect(json).not.toContain(secret);
  });
  it("filters by type, price and verified-only", async () => {
    const s = (p: Record<string, string>) =>
      searchListings(db, publicActor, { city: `Cotonou${tag}`, availability: "all", ...p });
    expect((await s({ type: "HOUSE" })).items.map((i) => i.slug)).toEqual([`${tag}-1`]);
    expect((await s({ maxPrice: "60000" })).items.map((i) => i.slug).sort()).toEqual([
      `${tag}-2`,
      `${tag}-msa`,
    ]);
    expect((await s({ verified: "1" })).items.map((i) => i.slug).sort()).toEqual([
      `${tag}-0`,
      `${tag}-msa`,
    ]);
  });
  it("a draft listing is invisible to the public", async () => {
    expect(await getListing(db, publicActor, `${tag}-draft`)).toBeNull();
    expect(await getListing(db, housingAdmin, `${tag}-draft`)).not.toBeNull();
  });
});

describe("request basket (spec §10, §44 D)", () => {
  it("a visitor requests three properties; staff check each with the agent; the outcome is derived", async () => {
    const req = await submitPropertyRequest(db, publicActor, {
      propertyIds: props.map((p) => p.id),
      contactName: "Visitor",
      contactPhone: "+229 01 97 00 00 11",
      preferredContact: "WHATSAPP",
    });
    expect(req.status).toBe("SUBMITTED");
    expect(req.reference).toMatch(/^TGH-REQ-\d{4}-\d{6}$/);

    // Event creators and tenants can't process requests.
    await expect(
      advanceRequest(
        db,
        userActor(randomUUID(), [["HOUSING", "EVENT_CREATOR"]]),
        req.id,
        "REVIEWING",
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
    // Can't skip states.
    await expect(
      advanceRequest(db, housingAdmin, req.id, "CUSTOMER_CONTACTED"),
    ).rejects.toBeInstanceOf(PropertyError);

    await advanceRequest(db, housingAdmin, req.id, "REVIEWING");
    await advanceRequest(db, housingAdmin, req.id, "AVAILABILITY_CHECKING");
    const items = await db.propertyRequestItem.findMany({
      where: { requestId: req.id },
      orderBy: { createdAt: "asc" },
    });
    const byProp = (pid: string) => items.find((i) => i.propertyId === pid)!.id;
    await recordAvailabilityCheck(db, housingAdmin, {
      itemId: byProp(props[0]!.id),
      result: "AVAILABLE",
      agentId: null,
    });
    await recordAvailabilityCheck(db, housingAdmin, {
      itemId: byProp(props[1]!.id),
      result: "AVAILABLE",
      agentId,
      notes: "Agent confirmed by phone",
    });
    expect((await db.propertyRequest.findUniqueOrThrow({ where: { id: req.id } })).status).toBe(
      "AVAILABILITY_CHECKING",
    );
    await recordAvailabilityCheck(db, housingAdmin, {
      itemId: byProp(props[2]!.id),
      result: "UNAVAILABLE",
      agentId,
    });

    const after = await db.propertyRequest.findUniqueOrThrow({
      where: { id: req.id },
      include: { history: { orderBy: { createdAt: "asc" } } },
    });
    expect(after.status).toBe("PARTIALLY_AVAILABLE");
    expect(after.history.map((h) => h.toStatus)).toEqual([
      "SUBMITTED",
      "REVIEWING",
      "AVAILABILITY_CHECKING",
      "PARTIALLY_AVAILABLE",
    ]);
    const house = await db.property.findUniqueOrThrow({ where: { id: props[1]!.id } });
    expect(house.availability).toBe("AVAILABLE");
    expect(house.lastCheckedAt).not.toBeNull();
    expect(await db.availabilityCheck.count({ where: { propertyId: props[1]!.id, agentId } })).toBe(
      1,
    );

    await advanceRequest(
      db,
      housingAdmin,
      req.id,
      "CUSTOMER_CONTACTED",
      "Sent options on WhatsApp",
    );
    await advanceRequest(db, housingAdmin, req.id, "CLOSED");
    expect(
      (await db.propertyRequest.findUniqueOrThrow({ where: { id: req.id } })).closedAt,
    ).not.toBeNull();
    await expect(advanceRequest(db, housingAdmin, req.id, "REVIEWING")).rejects.toBeInstanceOf(
      PropertyError,
    );
  });
  it("refuses unpublished properties and more than five", async () => {
    const draft = await db.property.findFirstOrThrow({ where: { slug: `${tag}-draft` } });
    await expect(
      submitPropertyRequest(db, publicActor, {
        propertyIds: [draft.id],
        contactName: "X Y",
        contactPhone: "+22901970000",
        preferredContact: "PHONE",
      }),
    ).rejects.toBeInstanceOf(PropertyError);
    await expect(
      submitPropertyRequest(db, publicActor, {
        propertyIds: Array.from({ length: 6 }, () => randomUUID()),
        contactName: "X Y",
        contactPhone: "+22901970000",
        preferredContact: "PHONE",
      }),
    ).rejects.toThrow(/up to 5/);
  });
});

describe("Mini Service Apartment rooms (spec §11)", () => {
  it("room status changes instantly and the listing follows", async () => {
    await setUnitAvailability(db, housingAdmin, msa.rooms[0]!, "OCCUPIED");
    await setUnitAvailability(db, housingAdmin, msa.rooms[2]!, "OCCUPIED");
    expect((await db.property.findUniqueOrThrow({ where: { id: msa.id } })).availability).toBe(
      "OCCUPIED",
    );
    await setUnitAvailability(db, housingAdmin, msa.rooms[2]!, "AVAILABLE");
    expect((await db.property.findUniqueOrThrow({ where: { id: msa.id } })).availability).toBe(
      "AVAILABLE",
    );
    await expect(
      setUnitAvailability(
        db,
        userActor(randomUUID(), [["HOUSING", "TENANT"]]),
        msa.rooms[0]!,
        "AVAILABLE",
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("QR onboarding (spec §13, §44 C) and rent (§44 B)", () => {
  it("scan → account → details → verification links the tenancy; then rent flows to a receipt", async () => {
    const room = msa.rooms[2]!;
    const first = await issueUnitQr(db, housingAdmin, room);
    const { qr } = await issueUnitQr(db, housingAdmin, room); // re-issue revokes the old poster
    expect(await resolveQr(db, first.qr.token)).toBeNull();
    expect(await resolveQr(db, qr.token)).toMatchObject({ unitName: "Room 3" });

    const person = await createUser(db, { displayName: "New Tenant" });
    const me = userActor(person.id, [], { label: "New Tenant" });
    await expect(
      submitOnboarding(db, publicActor, {
        token: qr.token,
        fullName: "New Tenant",
        phone: "+22901970000",
        emergencyContact: "Sister +22901970001",
        consent: true,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    const ob = await submitOnboarding(db, me, {
      token: qr.token,
      fullName: "New Tenant",
      phone: "+22901970000",
      emergencyContact: "Sister +22901970001",
      consent: true,
    });
    await expect(
      submitOnboarding(db, me, {
        token: qr.token,
        fullName: "New Tenant",
        phone: "+22901970000",
        emergencyContact: "Sister +22901970001",
        consent: true,
      }),
    ).rejects.toThrow(/already submitted/);

    // Submitting alone links nothing and grants no role.
    expect(await db.tenancy.count({ where: { tenant: { userId: person.id } } })).toBe(0);
    expect(await db.roleMembership.count({ where: { userId: person.id, role: "TENANT" } })).toBe(0);

    await expect(
      approveOnboarding(
        db,
        userActor(randomUUID(), [["HOUSING", "HOUSING_ADMIN"]], { twoFactorVerified: false }),
        { onboardingId: ob.id, startDate: "2026-12-01", rentAmount: "60000", dueDay: 1 },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
    const tenancy = await approveOnboarding(db, housingAdmin, {
      onboardingId: ob.id,
      startDate: "2026-12-01",
      rentAmount: "60000",
      dueDay: 1,
    });
    expect(tenancy.status).toBe("ACTIVE");
    expect(tenancy.nextDueDate?.toISOString().slice(0, 10)).toBe("2026-12-01");
    expect(
      await db.roleMembership.count({
        where: { userId: person.id, app: "HOUSING", role: "TENANT", revokedAt: null },
      }),
    ).toBe(1);
    expect((await db.unit.findUniqueOrThrow({ where: { id: room } })).availability).toBe(
      "OCCUPIED",
    );

    // A second onboarding for an occupied unit can't be approved.
    const other = userActor((await createUser(db)).id, []);
    const ob2 = await submitOnboarding(db, other, {
      token: qr.token,
      fullName: "Second Person",
      phone: "+22901970002",
      emergencyContact: "Friend +22901970003",
      consent: true,
    });
    await expect(
      approveOnboarding(db, housingAdmin, {
        onboardingId: ob2.id,
        startDate: "2026-12-01",
        rentAmount: "60000",
        dueDay: 1,
      }),
    ).rejects.toThrow(/active tenancy/);

    // Rent: tenant pays → TG Management verifies → receipt in TG Housing, next due date moves on.
    const tenant = userActor(person.id, [["HOUSING", "TENANT"]], { label: "New Tenant" });
    const pay = await submitManualRentPayment(db, tenant, {
      tenancyId: tenancy.id,
      months: 1,
      paidAt: new Date("2026-12-02T09:00:00Z"),
      method: "MOBILE_MONEY",
      payerReference: "MTN-777",
      evidence: [
        {
          storageKey: `evidence/housing/2026/${randomUUID()}.png`,
          contentType: "image/png",
          sizeBytes: 1000,
        },
      ],
    });
    await deliverAll();
    const txn = await db.transaction.findFirstOrThrow({
      where: { sourceSystem: "HOUSING", sourceRecordId: pay.id },
      include: { propertyRef: true, category: true },
    });
    expect(txn.category.slug).toBe("rent");
    expect(txn.propertyRef?.housingUnitId).toBe(room);
    await verifyTransaction(db, mgmtAdmin, txn.id);
    await deliverAll();
    const paid = await db.rentPayment.findUniqueOrThrow({
      where: { id: pay.id },
      include: { receipt: true },
    });
    expect(paid.status).toBe("VERIFIED");
    expect(paid.receipt?.receiptNumber).toMatch(/^TGH-RCT-\d{4}-\d{6}$/);
    expect(
      (await db.tenancy.findUniqueOrThrow({ where: { id: tenancy.id } })).nextDueDate
        ?.toISOString()
        .slice(0, 10),
    ).toBe("2027-01-01");
    expect(
      (
        await db.receiptReference.findUniqueOrThrow({
          where: { receiptNumber: paid.receipt!.receiptNumber },
        })
      ).transactionId,
    ).toBe(txn.id);

    // The dashboard shows only this tenant's data.
    const dash = await getTenantDashboard(db, tenant);
    expect(dash?.active?.id).toBe(tenancy.id);
    expect(dash?.notifications.some((n) => n.type === "rent.payment.verified")).toBe(true);
    expect((await getTenantDashboard(db, other))?.active ?? null).toBeNull();

    // A rejected payment carries its reason back to the tenant.
    const pay2 = await submitManualRentPayment(db, tenant, {
      tenancyId: tenancy.id,
      months: 2,
      paidAt: new Date(),
      method: "MOBILE_MONEY",
      payerReference: "MTN-778",
      evidence: [],
    });
    // Two months in advance: the server sets the period and the amount (D-050).
    expect(pay2.amount.toFixed(0)).toBe("120000");
    expect(pay2.periodStart.toISOString().slice(0, 10)).toBe("2027-01-01");
    expect(pay2.periodEnd.toISOString().slice(0, 10)).toBe("2027-02-28");
    // No second payment while one is being checked, and only 1–12 whole months.
    const again = (months: number) =>
      submitManualRentPayment(db, tenant, {
        tenancyId: tenancy.id,
        months,
        paidAt: new Date(),
        method: "MOBILE_MONEY",
        payerReference: null,
        evidence: [],
      });
    await expect(again(1)).rejects.toMatchObject({ code: "PAYMENT_PENDING" });
    await expect(again(0)).rejects.toMatchObject({ code: "INVALID_MONTHS" });
    await expect(again(13)).rejects.toMatchObject({ code: "INVALID_MONTHS" });
    await expect(again(1.5)).rejects.toMatchObject({ code: "INVALID_MONTHS" });
    await deliverAll();
    const t2 = await db.transaction.findFirstOrThrow({ where: { sourceRecordId: pay2.id } });
    await rejectTransaction(db, mgmtAdmin, t2.id, "Reference not on the MTN statement");
    await deliverAll();
    expect(await db.rentPayment.findUniqueOrThrow({ where: { id: pay2.id } })).toMatchObject({
      status: "REJECTED",
      rejectionReason: "Reference not on the MTN statement",
    });
  });
});

describe("events (spec §9, §17, §44 E)", () => {
  async function creator(name: string) {
    const u = await createUser(db, { displayName: name });
    await db.eventCreator.create({ data: { userId: u.id, displayName: name } });
    return userActor(u.id, [["HOUSING", "EVENT_CREATOR"]], { label: name });
  }
  const input = (title: string) => ({
    title,
    organizer: "Demo org",
    startsAt: "2027-03-14T18:00",
    country: "BJ" as const,
    city: "Cotonou",
    venue: "Demo hall",
    description: "A demo event for the end-to-end test suite.",
  });

  it("draft → submit → reject (reason) → fix → resubmit → approve → published on TechVerse", async () => {
    const a = await creator("Creator A");
    const b = await creator("Creator B");
    const draft = await saveEventDraft(db, a, null, input(`Founders night ${tag}`));
    expect(draft.status).toBe("DRAFT");
    await expect(saveEventDraft(db, b, draft.id, input("Hijack"))).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    await expect(submitEvent(db, b, draft.id)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(reviewEvent(db, a, draft.id, { approve: true })).rejects.toBeInstanceOf(
      ForbiddenError,
    ); // creators can't self-publish

    await submitEvent(db, a, draft.id);
    await expect(
      saveEventDraft(db, a, draft.id, input("Edited while submitted")),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await reviewEvent(db, housingAdmin, draft.id, {
      approve: false,
      reason: "Add the venue address",
    });
    expect(
      (await db.housingEvent.findUniqueOrThrow({ where: { id: draft.id } })).rejectionReason,
    ).toBe("Add the venue address");

    await saveEventDraft(db, a, draft.id, {
      ...input(`Founders night ${tag}`),
      venue: "Demo hall, Haie Vive",
    });
    expect((await db.housingEvent.findUniqueOrThrow({ where: { id: draft.id } })).status).toBe(
      "DRAFT",
    );
    await submitEvent(db, a, draft.id);
    await reviewEvent(db, housingAdmin, draft.id, { approve: true });
    const pub = await db.housingEvent.findUniqueOrThrow({ where: { id: draft.id } });
    expect(pub.status).toBe("PUBLISHED");
    expect(pub.highlightUntil!.getTime()).toBeGreaterThan(Date.now());

    await deliverAll();
    const tv = await db.tvEvent.findUniqueOrThrow({ where: { sourceEventId: draft.id } });
    expect(tv).toMatchObject({
      status: "PUBLISHED",
      title: `Founders night ${tag}`,
      sourceApp: "HOUSING",
    });
  });
  it("refuses events in the past", async () => {
    const a = await creator("Creator C");
    await expect(
      saveEventDraft(db, a, null, { ...input("Old event"), startsAt: "2020-01-01T10:00" }),
    ).rejects.toThrow(/past/);
  });
});
