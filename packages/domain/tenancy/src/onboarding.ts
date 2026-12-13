/** QR codes and tenant onboarding (spec §13, §44 C). A tenancy is linked only after admin verification. */
import { randomBytes } from "node:crypto";
import type { Db } from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import { ensure, type Actor } from "@techverse/platform-auth";
import { notify } from "@techverse/platform-notifications";
import {
  ApproveOnboardingInput,
  DomainError,
  OnboardingInput,
  nextDueDateAfter,
  type ApproveOnboardingInput as ApproveT,
  type OnboardingInput as OnboardingT,
} from "./model.ts";
import { canManageTenants, canStartOnboarding } from "./policies.ts";

/** New printable QR for a unit; any older active code for that unit is revoked. */
export async function issueUnitQr(db: Db, actor: Actor, unitId: string) {
  ensure(canManageTenants(actor));
  const admin = actor as Extract<Actor, { kind: "user" }>;
  return db.$transaction(async (tx) => {
    const unit = await tx.unit.findUnique({ where: { id: unitId }, include: { property: true } });
    if (!unit) throw new DomainError("NOT_FOUND", "Unit not found.");
    await tx.unitQrCode.updateMany({
      where: { unitId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    const qr = await tx.unitQrCode.create({
      data: { unitId, token: randomBytes(16).toString("hex"), createdById: admin.userId },
    });
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: "unit_qr.issued",
      targetType: "Unit",
      targetId: unitId,
      after: { qrId: qr.id },
    });
    return { qr, unit };
  });
}

/** What a scanned QR reveals publicly: only the property and unit names. */
export async function resolveQr(db: Db, token: string) {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  const qr = await db.unitQrCode.findUnique({
    where: { token },
    include: {
      unit: { include: { property: { select: { title: true, area: true, city: true } } } },
    },
  });
  if (!qr || qr.revokedAt) return null;
  return {
    qrId: qr.id,
    unitId: qr.unitId,
    unitName: qr.unit.name,
    propertyTitle: qr.unit.property.title,
    area: qr.unit.property.area,
    city: qr.unit.property.city,
  };
}

export async function getQrForPrint(db: Db, actor: Actor, unitId: string) {
  ensure(canManageTenants(actor));
  return db.unitQrCode.findFirst({
    where: { unitId, revokedAt: null },
    include: { unit: { include: { property: true } } },
  });
}

/** Signed-in person submits their details from the QR page. No tenancy is created here. */
export async function submitOnboarding(db: Db, actor: Actor, raw: OnboardingT) {
  ensure(canStartOnboarding(actor), "Create an account or sign in first.");
  const input = OnboardingInput.parse(raw);
  const me = actor as Extract<Actor, { kind: "user" }>;
  const qr = await resolveQr(db, input.token);
  if (!qr)
    throw new DomainError(
      "NOT_FOUND",
      "This QR code is no longer valid. Ask TG Housing for a new one.",
    );
  return db.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: me.userId } });
    const tenant = await tx.tenant.upsert({
      where: { userId: me.userId },
      create: {
        userId: me.userId,
        fullName: input.fullName,
        phone: input.phone,
        email: user.email,
        emergencyContact: input.emergencyContact,
      },
      update: {
        fullName: input.fullName,
        phone: input.phone,
        emergencyContact: input.emergencyContact,
      },
    });
    const open = await tx.tenantOnboarding.findFirst({
      where: {
        tenantId: tenant.id,
        unitId: qr.unitId,
        status: { in: ["SUBMITTED", "UNDER_REVIEW"] },
      },
    });
    if (open)
      throw new DomainError(
        "ALREADY_SUBMITTED",
        "You’ve already submitted your details for this unit. TG Housing will verify them.",
      );
    const ob = await tx.tenantOnboarding.create({
      data: {
        tenantId: tenant.id,
        unitId: qr.unitId,
        qrCodeId: qr.qrId,
        formData: {
          occupation: input.occupation ?? null,
          emergencyContact: input.emergencyContact,
          confirmedAt: new Date().toISOString(),
        },
        status: "SUBMITTED",
      },
    });
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: "onboarding.submitted",
      targetType: "TenantOnboarding",
      targetId: ob.id,
      after: { unit: qr.unitName },
    });
    return ob;
  });
}

export async function myOnboardings(db: Db, actor: Actor) {
  if (actor.kind !== "user") return [];
  return db.tenantOnboarding.findMany({
    where: { tenant: { userId: actor.userId } },
    orderBy: { createdAt: "desc" },
    include: { unit: { include: { property: { select: { title: true } } } } },
  });
}

export async function listOnboardingQueue(db: Db, actor: Actor) {
  ensure(canManageTenants(actor));
  return db.tenantOnboarding.findMany({
    where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
    orderBy: { createdAt: "asc" },
    include: {
      tenant: { include: { user: { select: { email: true } } } },
      unit: {
        include: {
          property: { select: { title: true } },
          tenancies: { where: { status: "ACTIVE" }, select: { id: true } },
        },
      },
    },
  });
}

/**
 * Verify the person and link them to the unit: creates the ACTIVE tenancy,
 * grants the TENANT role in TG Housing, marks the room occupied. One transaction.
 */
export async function approveOnboarding(db: Db, actor: Actor, raw: ApproveT) {
  ensure(canManageTenants(actor));
  const input = ApproveOnboardingInput.parse(raw);
  const admin = actor as Extract<Actor, { kind: "user" }>;
  return db.$transaction(async (tx) => {
    const ob = await tx.tenantOnboarding.findUnique({
      where: { id: input.onboardingId },
      include: { tenant: true, unit: true },
    });
    if (!ob) throw new DomainError("NOT_FOUND", "Onboarding not found.");
    if (ob.status !== "SUBMITTED" && ob.status !== "UNDER_REVIEW")
      throw new DomainError("WRONG_STATE", "This onboarding was already reviewed.");
    const occupied = await tx.tenancy.count({ where: { unitId: ob.unitId, status: "ACTIVE" } });
    if (occupied)
      throw new DomainError(
        "UNIT_OCCUPIED",
        "This unit already has an active tenancy. End it first.",
      );

    const start = new Date(`${input.startDate}T00:00:00Z`);
    const firstDue = input.nextDueDate
      ? new Date(`${input.nextDueDate}T00:00:00Z`)
      : nextDueDateAfter(new Date(start.getTime() - 86_400_000), input.dueDay);
    if (firstDue < start)
      throw new DomainError(
        "INVALID_DUE_DATE",
        "The next rent date can't be before the start date.",
      );
    const tenancy = await tx.tenancy.create({
      data: {
        reference: `TGH-TEN-${String((await tx.tenancy.count()) + 1).padStart(4, "0")}`,
        tenantId: ob.tenantId,
        unitId: ob.unitId,
        startDate: start,
        rentAmount: input.rentAmount,
        dueDay: input.dueDay,
        nextDueDate: firstDue,
        status: "ACTIVE",
        verifiedById: admin.userId,
        verifiedAt: new Date(),
      },
    });
    await tx.tenantOnboarding.update({
      where: { id: ob.id },
      data: {
        status: "APPROVED",
        reviewedById: admin.userId,
        reviewedAt: new Date(),
        tenancyId: tenancy.id,
      },
    });
    await tx.roleMembership.upsert({
      where: { userId_app_role: { userId: ob.tenant.userId, app: "HOUSING", role: "TENANT" } },
      create: { userId: ob.tenant.userId, app: "HOUSING", role: "TENANT", grantedBy: admin.userId },
      update: { revokedAt: null, grantedBy: admin.userId },
    });
    await tx.unit.update({ where: { id: ob.unitId }, data: { availability: "OCCUPIED" } });
    const siblings = await tx.unit.findMany({
      where: { propertyId: ob.unit.propertyId },
      select: { availability: true },
    });
    await tx.property.update({
      where: { id: ob.unit.propertyId },
      data: {
        availability: siblings.some((s) => s.availability === "AVAILABLE")
          ? "AVAILABLE"
          : "OCCUPIED",
        lastCheckedAt: new Date(),
      },
    });
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: "onboarding.approved",
      targetType: "TenantOnboarding",
      targetId: ob.id,
      after: { tenancy: tenancy.reference, unit: ob.unit.code },
    });
    await notify(tx, {
      app: "HOUSING",
      recipientUserId: ob.tenant.userId,
      channel: "IN_APP",
      type: "tenancy.activated",
      title: "Welcome home",
      body: `Your tenancy for ${ob.unit.name} is active. Your tenant dashboard is ready.`,
      fr: {
        title: "Bienvenue chez vous",
        body: `Votre location pour ${ob.unit.name} est active. Votre espace locataire est prêt.`,
      },
      related: { type: "Tenancy", id: tenancy.id },
    });
    return tenancy;
  });
}

export async function rejectOnboarding(db: Db, actor: Actor, onboardingId: string, reason: string) {
  ensure(canManageTenants(actor));
  const admin = actor as Extract<Actor, { kind: "user" }>;
  if (reason.trim().length < 5)
    throw new DomainError("INVALID_INPUT", "Give a reason (at least 5 characters).");
  return db.$transaction(async (tx) => {
    const ob = await tx.tenantOnboarding.findUnique({
      where: { id: onboardingId },
      include: { tenant: true },
    });
    if (!ob || (ob.status !== "SUBMITTED" && ob.status !== "UNDER_REVIEW"))
      throw new DomainError("WRONG_STATE", "This onboarding can’t be rejected now.");
    await tx.tenantOnboarding.update({
      where: { id: ob.id },
      data: {
        status: "REJECTED",
        reviewedById: admin.userId,
        reviewedAt: new Date(),
        rejectionReason: reason.trim(),
      },
    });
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: "onboarding.rejected",
      targetType: "TenantOnboarding",
      targetId: ob.id,
      reason: reason.trim(),
    });
    await notify(tx, {
      app: "HOUSING",
      recipientUserId: ob.tenant.userId,
      channel: "IN_APP",
      type: "onboarding.rejected",
      title: "We couldn’t verify your details",
      body: reason.trim(),
      fr: { title: "Nous n’avons pas pu vérifier vos informations", body: reason.trim() },
      related: { type: "TenantOnboarding", id: ob.id },
    });
  });
}
