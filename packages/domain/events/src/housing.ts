/** TG Housing events: creators draft/submit, housing admins approve/reject/publish. */
import type { Db, Tx } from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import { ensure, type Actor } from "@techverse/platform-auth";
import { enqueue } from "@techverse/platform-outbox";
import { notify } from "@techverse/platform-notifications";
import {
  COUNTRY_LABEL,
  EventError,
  EventInput,
  HIGHLIGHT_DAYS,
  MAX_EVENT_CREATORS,
  type EventInput as EventInputT,
} from "./model.ts";
import {
  canCreateEvent,
  canEditEvent,
  canReviewEvent,
  canSubmitEvent,
  canViewEvent,
} from "./policies.ts";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
const asRecord = (e: {
  creator: { userId: string };
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED" | "PUBLISHED" | "ARCHIVED";
}) => ({ creatorUserId: e.creator.userId, status: e.status });

/** Dates from <input type="datetime-local"> are local Benin time (WAT, UTC+1). */
const fromLocal = (v: string) => new Date(`${v.length === 16 ? `${v}:00` : v}+01:00`);

async function creatorFor(db: Db, actor: Actor) {
  if (actor.kind !== "user") return null;
  return db.eventCreator.findUnique({ where: { userId: actor.userId } });
}

export async function listMyEvents(db: Db, actor: Actor) {
  const c = await creatorFor(db, actor);
  if (!c) return [];
  return db.housingEvent.findMany({ where: { creatorId: c.id }, orderBy: { updatedAt: "desc" } });
}

export async function getEventForEditing(db: Db, actor: Actor, id: string) {
  const e = await db.housingEvent.findUnique({ where: { id }, include: { creator: true } });
  if (!e || !canViewEvent(actor, asRecord(e))) return null;
  return {
    event: e,
    canEdit: canEditEvent(actor, asRecord(e)),
    canSubmit: canSubmitEvent(actor, asRecord(e)),
  };
}

export async function saveEventDraft(db: Db, actor: Actor, id: string | null, raw: EventInputT) {
  ensure(canCreateEvent(actor));
  const input = EventInput.parse(raw);
  const startsAt = fromLocal(input.startsAt);
  if (startsAt.getTime() < Date.now())
    throw new EventError("IN_PAST", "The start date is in the past.");
  const data = {
    title: input.title,
    organizer: input.organizer,
    startsAt,
    endsAt: input.endsAt ? fromLocal(input.endsAt) : null,
    country: input.country === "OTHER" ? "ZZ" : input.country,
    city: input.city,
    venue: input.venue,
    description: input.description,
    registrationUrl: input.registrationUrl || null,
  };
  return db.$transaction(async (tx) => {
    if (id) {
      const before = await tx.housingEvent.findUnique({
        where: { id },
        include: { creator: true },
      });
      if (!before) throw new EventError("NOT_FOUND", "Event not found.");
      ensure(canEditEvent(actor, asRecord(before)), "This event can’t be edited now.");
      // Editing a rejected event turns it back into a draft for resubmission.
      const after = await tx.housingEvent.update({
        where: { id },
        data: { ...data, status: before.status === "REJECTED" ? "DRAFT" : before.status },
      });
      await writeAudit(tx, {
        app: "HOUSING",
        actor,
        action: "event.updated",
        targetType: "HousingEvent",
        targetId: id,
        before,
        after,
      });
      return after;
    }
    const creator = await creatorFor(db, actor);
    if (!creator)
      throw new EventError("INVALID_INPUT", "Only event-creator accounts can create events here.");
    const created = await tx.housingEvent.create({
      data: {
        ...data,
        creatorId: creator.id,
        slug: `${slugify(input.title)}-${Math.random().toString(36).slice(2, 7)}`,
        status: "DRAFT",
      },
    });
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: "event.drafted",
      targetType: "HousingEvent",
      targetId: created.id,
      after: created,
    });
    return created;
  });
}

export async function submitEvent(db: Db, actor: Actor, id: string) {
  return db.$transaction(async (tx) => {
    const e = await tx.housingEvent.findUnique({ where: { id }, include: { creator: true } });
    if (!e) throw new EventError("NOT_FOUND", "Event not found.");
    ensure(canSubmitEvent(actor, asRecord(e)), "Only the creator can submit a draft.");
    const after = await tx.housingEvent.update({
      where: { id, status: e.status },
      data: { status: "SUBMITTED", submittedAt: new Date(), rejectionReason: null },
    });
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: "event.submitted",
      targetType: "HousingEvent",
      targetId: id,
      before: { status: e.status },
      after: { status: after.status },
    });
    return after;
  });
}

export async function listEventsForReview(db: Db, actor: Actor) {
  ensure(canReviewEvent(actor));
  return db.housingEvent.findMany({
    where: { status: { in: ["SUBMITTED", "APPROVED"] } },
    orderBy: { submittedAt: "asc" },
    include: { creator: true },
  });
}

/** Approve and publish in one step, or reject with a reason (spec §39: who, when, what). */
export async function reviewEvent(
  db: Db,
  actor: Actor,
  id: string,
  decision: { approve: true } | { approve: false; reason: string },
) {
  ensure(canReviewEvent(actor));
  const admin = actor as Extract<Actor, { kind: "user" }>;
  if (!decision.approve && decision.reason.trim().length < 5)
    throw new EventError("INVALID_INPUT", "Give a reason (at least 5 characters).");
  return db.$transaction(async (tx) => {
    const e = await tx.housingEvent.findUnique({ where: { id }, include: { creator: true } });
    if (!e) throw new EventError("NOT_FOUND", "Event not found.");
    if (e.status !== "SUBMITTED" && e.status !== "APPROVED")
      throw new EventError("WRONG_STATE", "Only submitted events can be reviewed.");
    const now = new Date();
    if (!decision.approve) {
      await tx.housingEvent.update({
        where: { id },
        data: {
          status: "REJECTED",
          reviewedById: admin.userId,
          reviewedAt: now,
          rejectionReason: decision.reason.trim(),
        },
      });
      await writeAudit(tx, {
        app: "HOUSING",
        actor,
        action: "event.rejected",
        targetType: "HousingEvent",
        targetId: id,
        before: { status: e.status },
        after: { status: "REJECTED" },
        reason: decision.reason.trim(),
      });
      await notify(tx, {
        app: "HOUSING",
        recipientUserId: e.creator.userId,
        channel: "IN_APP",
        type: "event.rejected",
        title: "Event not approved",
        body: `“${e.title}”: ${decision.reason.trim()}`,
        fr: { title: "Événement non approuvé", body: `« ${e.title} » : ${decision.reason.trim()}` },
        related: { type: "HousingEvent", id },
      });
      return;
    }
    const highlightUntil = new Date(
      Math.min(e.startsAt.getTime(), now.getTime() + HIGHLIGHT_DAYS * 86_400_000),
    );
    await tx.housingEvent.update({
      where: { id },
      data: {
        status: "PUBLISHED",
        reviewedById: admin.userId,
        reviewedAt: now,
        publishedAt: now,
        highlightUntil,
        rejectionReason: null,
      },
    });
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: "event.approved_published",
      targetType: "HousingEvent",
      targetId: id,
      before: { status: e.status },
      after: { status: "PUBLISHED" },
    });
    await enqueue(tx, {
      type: "event.approved",
      version: 1,
      sourceApp: "HOUSING",
      idempotencyKey: `event.approved:${e.id}`,
      payload: {
        eventId: e.id,
        slug: e.slug,
        title: e.title,
        organizer: e.organizer,
        startsAt: e.startsAt.toISOString(),
        endsAt: e.endsAt?.toISOString() ?? null,
        location: [e.venue, e.city, COUNTRY_LABEL[e.country]].filter(Boolean).join(", "),
        description: e.description,
        flyerKey: e.flyerKey,
        registrationUrl: e.registrationUrl,
        approvedBy: { userId: admin.userId, label: admin.label },
        approvedAt: now.toISOString(),
      },
    });
    await notify(tx, {
      app: "HOUSING",
      recipientUserId: e.creator.userId,
      channel: "IN_APP",
      type: "event.published",
      title: "Event published",
      body: `“${e.title}” is now live on TG Housing and TechVerse Global.`,
      fr: {
        title: "Événement publié",
        body: `« ${e.title} » est maintenant en ligne sur TG Housing et TechVerse Global.`,
      },
      related: { type: "HousingEvent", id },
    });
  });
}

export function listPublishedHousingEvents(db: Db, opts: { now?: Date; take?: number } = {}) {
  const now = opts.now ?? new Date();
  return db.housingEvent.findMany({
    where: { status: "PUBLISHED", startsAt: { gte: new Date(now.getTime() - 6 * 3600_000) } },
    orderBy: { startsAt: "asc" },
    take: opts.take ?? 50,
  });
}

export const getPublishedHousingEvent = (db: Db, slug: string) =>
  db.housingEvent.findFirst({ where: { slug, status: "PUBLISHED" } });

export const housingHighlight = (db: Db, now = new Date()) =>
  db.housingEvent.findFirst({
    where: { status: "PUBLISHED", highlightUntil: { gt: now }, startsAt: { gte: now } },
    orderBy: { startsAt: "asc" },
  });

/**
 * Give a newly added event creator their profile. Runs inside the staff transaction
 * (domain-staff checks who may add people); enforces the five-creator limit (spec §9, D-016).
 */
export async function registerEventCreator(
  tx: Tx,
  granted: { userId: string; displayName: string },
) {
  const active = await tx.roleMembership.count({
    where: { app: "HOUSING", role: "EVENT_CREATOR", revokedAt: null },
  });
  if (active > MAX_EVENT_CREATORS)
    throw new EventError(
      "LIMIT_REACHED",
      `There are already ${MAX_EVENT_CREATORS} event creators. Remove one first.`,
    );
  await tx.eventCreator.upsert({
    where: { userId: granted.userId },
    create: { userId: granted.userId, displayName: granted.displayName },
    update: { isActive: true },
  });
}
