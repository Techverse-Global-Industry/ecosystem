/** Types, state machines and inputs for TG Housing properties (spec §7–§11). */
import { z } from "zod";
import type { Availability, PropertyRequestStatus } from "@techverse/platform-db";

export const PROPERTY_TYPES = [
  "SELF_CONTAINED",
  "ROOM_AND_PARLOUR",
  "APARTMENT",
  "HOUSE",
  "COMPLETE_BUILDING",
  "LAND",
  "SERVICE_APARTMENT",
  "OTHER",
] as const;
export const TYPE_LABEL: Record<(typeof PROPERTY_TYPES)[number], string> = {
  SELF_CONTAINED: "Self-contained",
  ROOM_AND_PARLOUR: "Room & parlour",
  APARTMENT: "Apartment",
  HOUSE: "House",
  COMPLETE_BUILDING: "Complete building",
  LAND: "Land",
  SERVICE_APARTMENT: "Service apartment",
  OTHER: "Other",
};

/** Request basket state machine (spec §10). Outcomes are derived from the item checks. */
export const REQUEST_TRANSITIONS: Record<PropertyRequestStatus, readonly PropertyRequestStatus[]> =
  {
    SUBMITTED: ["REVIEWING", "CLOSED"],
    REVIEWING: ["AVAILABILITY_CHECKING", "CLOSED"],
    AVAILABILITY_CHECKING: ["OPTIONS_CONFIRMED", "PARTIALLY_AVAILABLE", "NONE_AVAILABLE", "CLOSED"],
    OPTIONS_CONFIRMED: ["CUSTOMER_CONTACTED", "CLOSED"],
    PARTIALLY_AVAILABLE: ["CUSTOMER_CONTACTED", "CLOSED"],
    NONE_AVAILABLE: ["CUSTOMER_CONTACTED", "CLOSED"],
    CUSTOMER_CONTACTED: ["CLOSED"],
    CLOSED: [],
  };

export function outcomeFor(results: ("AVAILABLE" | "UNAVAILABLE")[]): PropertyRequestStatus {
  const ok = results.filter((r) => r === "AVAILABLE").length;
  return ok === results.length
    ? "OPTIONS_CONFIRMED"
    : ok === 0
      ? "NONE_AVAILABLE"
      : "PARTIALLY_AVAILABLE";
}

/** What the public sees about where a listing came from (spec §7–8). */
export function publicSourceLabel(p: {
  source: "DIRECT" | "AGENT";
  verification: "VERIFIED" | "UNCONFIRMED";
}) {
  return p.verification === "VERIFIED"
    ? "Verified"
    : p.source === "AGENT"
      ? "Agent listing · unconfirmed"
      : "Not yet verified";
}

export type PublicAvailability = "AVAILABLE" | "UNAVAILABLE" | "OCCUPIED" | "TO_CONFIRM";

/** What the public may be told: an unconfirmed agent listing is never shown as simply "available". */
export function publicAvailability(
  a: Availability,
  source: "DIRECT" | "AGENT",
  verification: "VERIFIED" | "UNCONFIRMED",
): PublicAvailability {
  if (
    a === "PENDING_VERIFICATION" ||
    (source === "AGENT" && verification === "UNCONFIRMED" && a === "AVAILABLE")
  )
    return "TO_CONFIRM";
  return a;
}

export function publicAvailabilityLabel(
  a: Availability,
  source: "DIRECT" | "AGENT",
  verification: "VERIFIED" | "UNCONFIRMED",
) {
  return {
    AVAILABLE: "Available",
    UNAVAILABLE: "Unavailable",
    OCCUPIED: "Occupied",
    TO_CONFIRM: "Availability to be confirmed",
  }[publicAvailability(a, source, verification)];
}

export const LISTING_PAGE_SIZE = 12;
const optInt = z.preprocess(
  (v) => (v === "" || v == null ? undefined : Number(v)),
  z.number().int().min(0).max(10_000_000_000).optional(),
);

export const ListingSearch = z.object({
  q: z.preprocess(
    (v) => (typeof v === "string" ? v.trim().slice(0, 80) : undefined),
    z.string().optional(),
  ),
  type: z.enum(PROPERTY_TYPES).optional().catch(undefined),
  city: z.string().trim().max(60).optional().catch(undefined),
  minPrice: optInt.catch(undefined),
  maxPrice: optInt.catch(undefined),
  bedrooms: optInt.catch(undefined),
  availability: z.enum(["available", "all"]).default("available").catch("available"),
  verified: z
    .preprocess((v) => v === "1" || v === "true" || v === true, z.boolean())
    .default(false)
    .catch(false),
  sort: z.enum(["newest", "price-asc", "price-desc"]).default("newest").catch("newest"),
  page: z.preprocess((v) => Number(v ?? 1), z.number().int().min(1).max(500)).catch(1),
});
export type ListingSearch = z.infer<typeof ListingSearch>;

const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ()-]{8,20}$/, "Enter a phone number, e.g. +229 01 97 00 00 00");

export const RequestInput = z.object({
  propertyIds: z
    .array(z.string().uuid())
    .min(1, "Choose at least one property")
    .max(5, "You can request up to 5 properties at once"),
  contactName: z.string().trim().min(2, "Enter your name").max(120),
  contactPhone: phone,
  contactEmail: z.union([z.literal(""), z.string().trim().email("Enter a valid email")]).optional(),
  preferredContact: z.enum(["PHONE", "WHATSAPP", "SMS", "EMAIL"]),
  notes: z.string().trim().max(1000).optional(),
});
export type RequestInput = z.infer<typeof RequestInput>;

export const ListingInput = z
  .object({
    title: z.string().trim().min(5).max(140),
    description: z.string().trim().min(10).max(5000),
    type: z.enum(PROPERTY_TYPES),
    bedrooms: z.number().int().min(0).max(50).nullable(),
    bathrooms: z.number().int().min(0).max(50).nullable(),
    city: z.string().trim().min(2).max(60),
    area: z.string().trim().min(2).max(80),
    addressPrivate: z.string().trim().max(300).nullable(),
    price: z.string().regex(/^\d{1,16}(\.\d{1,2})?$/, "Enter the price in FCFA"),
    pricePeriod: z.enum(["month", "year", "once"]),
    source: z.enum(["DIRECT", "AGENT"]),
    agentId: z.string().uuid().nullable(),
    amenities: z.array(z.string().trim().min(1).max(40)).max(20),
    listingStatus: z.enum(["DRAFT", "PENDING_REVIEW", "PUBLISHED", "ARCHIVED"]),
    isTgControlled: z.boolean(),
  })
  .refine((v) => v.source === "DIRECT" || v.agentId, {
    message: "Agent listings must name the source agent",
    path: ["agentId"],
  });
export type ListingInput = z.infer<typeof ListingInput>;

export const AgentInput = z.object({
  name: z.string().trim().min(2).max(120),
  phone,
  whatsapp: z.string().trim().max(30).nullable(),
  email: z.string().trim().email().nullable(),
  notes: z.string().trim().max(2000).nullable(),
  commissionTerms: z.string().trim().max(500).nullable(),
  isActive: z.boolean(),
});
export type AgentInput = z.infer<typeof AgentInput>;

export class PropertyError extends Error {
  constructor(
    readonly code: "NOT_FOUND" | "NOT_PUBLISHED" | "WRONG_STATE" | "INVALID_INPUT",
    message: string,
  ) {
    super(message);
    this.name = "PropertyError";
  }
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 70);
