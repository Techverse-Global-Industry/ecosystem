/**
 * Listings, agents and the request basket (spec §7–§11). Agent details and
 * internal notes are never public.
 */
import { actsAs, type Actor } from "@techverse/platform-auth";

export type ListingVisibility = {
  listingStatus: "DRAFT" | "PENDING_REVIEW" | "PUBLISHED" | "ARCHIVED";
};
export type RequestOwnership = { customerUserId: string | null };

const isAdmin = (a: Actor) => actsAs(a, "HOUSING", "HOUSING_ADMIN");

export const canViewListing = (a: Actor, l: ListingVisibility) =>
  l.listingStatus === "PUBLISHED" || isAdmin(a);

/** Create/edit listings, media, units and rooms; change availability. */
export const canManageListings = (a: Actor) => isAdmin(a);

/** Agent registry, agent links, internal notes, last-checked data. */
export const canViewAgentDetails = (a: Actor) => isAdmin(a);

/** Anyone, including visitors without an account, may send one request for several properties. */
export const canSubmitPropertyRequest = (_a: Actor) => true;

export const canViewPropertyRequest = (a: Actor, r: RequestOwnership) =>
  isAdmin(a) || (a.kind === "user" && r.customerUserId !== null && a.userId === r.customerUserId);

/** Move a request through Reviewing → Availability checking → … → Closed. */
export const canProcessPropertyRequest = (a: Actor) => isAdmin(a);
