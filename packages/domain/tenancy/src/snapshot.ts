/**
 * TG Housing's figures for TG Management (spec §26: occupancy, overdue rent),
 * published as the `housing.snapshot` contract. Run by the worker on a timer.
 */
import type { Db } from "@techverse/platform-db";
import { enqueue } from "@techverse/platform-outbox";
import type { HousingSnapshotV1 } from "@techverse/platform-contracts";

export async function buildHousingSnapshot(db: Db, now = new Date()): Promise<HousingSnapshotV1> {
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const [properties, overdue, active] = await Promise.all([
    db.property.findMany({
      where: { units: { some: {} } },
      select: { id: true, title: true, units: { select: { availability: true } } },
      orderBy: { title: "asc" },
    }),
    db.tenancy.findMany({
      where: { status: "ACTIVE", nextDueDate: { lt: today } },
      include: {
        tenant: { select: { fullName: true } },
        unit: { select: { name: true, property: { select: { title: true } } } },
      },
      orderBy: { nextDueDate: "asc" },
    }),
    db.tenancy.count({ where: { status: "ACTIVE" } }),
  ]);
  const units = properties.flatMap((p) => p.units);
  return {
    capturedAt: now.toISOString(),
    units: {
      total: units.length,
      occupied: units.filter((u) => u.availability === "OCCUPIED").length,
      available: units.filter((u) => u.availability === "AVAILABLE").length,
    },
    properties: properties.map((p) => ({
      propertyId: p.id,
      label: p.title,
      units: p.units.length,
      occupied: p.units.filter((u) => u.availability === "OCCUPIED").length,
    })),
    overdue: overdue.map((t) => ({
      tenancyId: t.id,
      tenancyReference: t.reference,
      tenant: t.tenant.fullName,
      unit: `${t.unit.property.title} — ${t.unit.name}`,
      dueSince: t.nextDueDate!.toISOString().slice(0, 10),
      rent: { amount: t.rentAmount.toFixed(2), currency: t.currency },
    })),
    activeTenancies: active,
  };
}

/** Enqueue a snapshot (at most one per minute — the idempotency key is the minute). */
export async function publishHousingSnapshot(db: Db, now = new Date()) {
  const payload = await buildHousingSnapshot(db, now);
  const minute = now.toISOString().slice(0, 16);
  return db.$transaction(async (tx) => {
    const exists = await tx.outboxEvent.findUnique({
      where: { idempotencyKey: `housing.snapshot:${minute}` },
    });
    if (exists) return exists;
    return enqueue(tx, {
      type: "housing.snapshot",
      version: 1,
      sourceApp: "HOUSING",
      idempotencyKey: `housing.snapshot:${minute}`,
      payload,
    });
  });
}
