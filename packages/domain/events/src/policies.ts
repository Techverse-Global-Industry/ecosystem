/**
 * Event publication (spec §6, §9, §17, §39): creators draft and submit their
 * own events; only housing admins approve, reject or publish.
 */
import { actsAs, type Actor } from "@techverse/platform-auth";

export type EventRecord = {
  creatorUserId: string;
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED" | "PUBLISHED" | "ARCHIVED";
};

const isAdmin = (a: Actor) => actsAs(a, "HOUSING", "HOUSING_ADMIN");
const isCreator = (a: Actor) => actsAs(a, "HOUSING", "EVENT_CREATOR");
const owns = (a: Actor, e: EventRecord) =>
  isCreator(a) && a.kind === "user" && a.userId === e.creatorUserId;

export const canCreateEvent = (a: Actor) => isCreator(a) || isAdmin(a);

/** Creators edit their own drafts (and rejected events, to fix them); admins edit any. */
export const canEditEvent = (a: Actor, e: EventRecord) =>
  isAdmin(a) || (owns(a, e) && (e.status === "DRAFT" || e.status === "REJECTED"));

export const canSubmitEvent = (a: Actor, e: EventRecord) =>
  owns(a, e) && (e.status === "DRAFT" || e.status === "REJECTED");

/** Approve, reject (with reason) or publish. */
export const canReviewEvent = (a: Actor) => isAdmin(a);

/** Published events are public; anything else only to its creator and admins. */
export const canViewEvent = (a: Actor, e: EventRecord) =>
  e.status === "PUBLISHED" || owns(a, e) || isAdmin(a);
