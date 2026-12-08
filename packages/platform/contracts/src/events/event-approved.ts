import { z } from "zod";
import { ActorRef } from "./common.ts";

/** event.approved v1 — an event was approved for publication (TG Housing → TechVerse). */
export const EventApprovedV1 = z.object({
  eventId: z.uuid(),
  slug: z.string().min(1),
  title: z.string().min(1),
  organizer: z.string().min(1),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime().nullable(),
  location: z.string().min(1),
  description: z.string(),
  flyerKey: z.string().nullable(),
  registrationUrl: z.url().nullable(),
  approvedBy: ActorRef,
  approvedAt: z.iso.datetime(),
});
export type EventApprovedV1 = z.infer<typeof EventApprovedV1>;
