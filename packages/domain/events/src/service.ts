/** Use cases for events (spec §6, §17, §39). Creator/approval flows arrive with TG Housing (Checkpoint 5). */
import type { Db } from "@techverse/platform-db";
import type { DeliveredEvent, EventApprovedV1 } from "@techverse/platform-contracts";
import type { Consumer } from "@techverse/platform-outbox";

/** Published TechVerse events, soonest first. */
export function listPublicEvents(db: Db, opts: { now?: Date; past?: boolean; take?: number } = {}) {
  const now = opts.now ?? new Date();
  return db.tvEvent.findMany({
    where: {
      status: "PUBLISHED",
      startsAt: opts.past ? { lt: now } : { gte: new Date(now.getTime() - 6 * 3600_000) },
    },
    orderBy: { startsAt: opts.past ? "desc" : "asc" },
    take: opts.take ?? 50,
  });
}

export const getPublicEvent = (db: Db, slug: string) =>
  db.tvEvent.findFirst({ where: { slug, status: "PUBLISHED" } });

/** The one event that may be highlighted on the home page right now (subtle, temporary — spec §6). */
export const activeHighlight = (db: Db, now = new Date()) =>
  db.tvEvent.findFirst({
    where: { status: "PUBLISHED", highlightUntil: { gt: now }, startsAt: { gte: now } },
    orderBy: { startsAt: "asc" },
  });

/** event.approved (from TG Housing) → published TechVerse event. Idempotent on the source event id. */
export const eventProjectionConsumer: Consumer = {
  name: "events.techverse-projection",
  handles: ["event.approved"],
  async handle(tx, event: DeliveredEvent) {
    const e = event.payload as EventApprovedV1;
    const data = {
      title: e.title,
      organizer: e.organizer,
      startsAt: new Date(e.startsAt),
      endsAt: e.endsAt ? new Date(e.endsAt) : null,
      location: e.location,
      description: e.description,
      flyerKey: e.flyerKey,
      registrationUrl: e.registrationUrl,
      status: "PUBLISHED" as const,
      sourceApp: "HOUSING" as const,
    };
    await tx.tvEvent.upsert({
      where: { sourceEventId: e.eventId },
      create: {
        ...data,
        slug: `${e.slug}-${e.eventId.slice(0, 6)}`,
        sourceEventId: e.eventId,
        highlightUntil: new Date(
          Math.min(new Date(e.startsAt).getTime(), Date.now() + 3 * 86_400_000),
        ),
      },
      update: data,
    });
  },
};
