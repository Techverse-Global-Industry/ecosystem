import { randomUUID } from "node:crypto";
import type { DbOrTx } from "@techverse/platform-db";

/** Minimal factories; each returns the created row. Values are fictional. */
export async function createUser(
  db: DbOrTx,
  overrides: { displayName?: string; email?: string } = {},
) {
  const id = randomUUID();
  return db.user.create({
    data: {
      id,
      displayName: overrides.displayName ?? `Test User ${id.slice(0, 4)}`,
      email: overrides.email ?? `${id}@example.test`,
    },
  });
}

export async function createActiveTenancy(db: DbOrTx, opts: { rent?: string } = {}) {
  const suffix = randomUUID().slice(0, 8);
  const user = await createUser(db, { displayName: `Tenant ${suffix}` });
  const tenant = await db.tenant.create({
    data: {
      userId: user.id,
      fullName: user.displayName,
      phone: `+22901${suffix.replace(/\D/g, "0").slice(0, 8).padEnd(8, "0")}`,
    },
  });
  const property = await db.property.create({
    data: {
      code: `TGH-P-${suffix}`,
      slug: `test-property-${suffix}`,
      title: "Test property",
      description: "Fictional test property",
      type: "SERVICE_APARTMENT",
      city: "Cotonou",
      area: "Fidjrossè",
      price: opts.rent ?? "45000",
      source: "DIRECT",
      verification: "VERIFIED",
      availability: "OCCUPIED",
      listingStatus: "PUBLISHED",
      isTgControlled: true,
    },
  });
  const unit = await db.unit.create({
    data: {
      propertyId: property.id,
      code: `U-${suffix}`,
      name: "Room 1",
      price: opts.rent ?? "45000",
      availability: "OCCUPIED",
    },
  });
  const tenancy = await db.tenancy.create({
    data: {
      reference: `TGH-TEN-${suffix}`,
      tenantId: tenant.id,
      unitId: unit.id,
      startDate: new Date("2026-01-01"),
      rentAmount: opts.rent ?? "45000",
      dueDay: 1,
      status: "ACTIVE",
    },
  });
  return { user, tenant, property, unit, tenancy };
}
