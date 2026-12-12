/** Event inputs and rules (spec §6, §9, §17, §39). */
import { z } from "zod";

/** The initial number of event-creator accounts (spec §9). A policy, not a DB limit (D-016). */
export const MAX_EVENT_CREATORS = 5;
/** How long a newly published event is highlighted on the home pages. */
export const HIGHLIGHT_DAYS = 3;

export const EventInput = z.object({
  title: z.string().trim().min(5, "Give the event a title").max(140),
  organizer: z.string().trim().min(2).max(120),
  startsAt: z.iso.datetime({ local: true, message: "Choose a start date and time" }),
  endsAt: z.union([z.literal(""), z.iso.datetime({ local: true })]).optional(),
  country: z.enum(["BJ", "NG", "TG", "GH", "OTHER"]),
  city: z.string().trim().min(2).max(80),
  venue: z.string().trim().min(2).max(160),
  description: z.string().trim().min(20, "Describe the event (at least 20 characters)").max(5000),
  registrationUrl: z
    .union([z.literal(""), z.url("Enter a full link starting with https://")])
    .optional(),
});
export type EventInput = z.infer<typeof EventInput>;

export class EventError extends Error {
  constructor(
    readonly code: "NOT_FOUND" | "WRONG_STATE" | "INVALID_INPUT" | "IN_PAST" | "LIMIT_REACHED",
    message: string,
  ) {
    super(message);
    this.name = "EventError";
  }
}

export const COUNTRY_LABEL: Record<string, string> = {
  BJ: "Benin",
  NG: "Nigeria",
  TG: "Togo",
  GH: "Ghana",
  OTHER: "",
};
