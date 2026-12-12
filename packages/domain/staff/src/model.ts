import { z } from "zod";
import type { AppKey, AppRole } from "@techverse/platform-auth";

/** The staff roles each app manages itself (D-066). Tenants and customers are never added here. */
export const STAFF_ROLES = {
  TECHVERSE: ["CONTENT_ADMIN"],
  HOUSING: ["HOUSING_ADMIN", "EVENT_CREATOR"],
  MANAGEMENT: ["MANAGEMENT_ADMIN"],
} as const satisfies Record<AppKey, readonly AppRole[]>;

/** Who manages staff in each app. Admins are equal: any of them can add or remove another. */
export const STAFF_MANAGER: Record<AppKey, AppRole> = {
  TECHVERSE: "CONTENT_ADMIN",
  HOUSING: "HOUSING_ADMIN",
  MANAGEMENT: "MANAGEMENT_ADMIN",
};

export type StaffRole<A extends AppKey> = (typeof STAFF_ROLES)[A][number];

export const AddStaffInput = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address").max(320)),
  displayName: z.string().trim().min(2, "Enter their full name").max(120),
  role: z.string(),
});
export type AddStaffInput = z.input<typeof AddStaffInput>;

/** Set-password links last 48 hours: long enough to forward on WhatsApp, short enough to expire unused. */
export const SETUP_LINK_TTL_SECONDS = 60 * 60 * 48;

export class StaffError extends Error {
  constructor(
    readonly code:
      | "INVALID_ROLE"
      | "ALREADY_STAFF"
      | "NOT_FOUND"
      | "SELF"
      | "LAST_ADMIN"
      | "NOT_STAFF"
      | "LINK_FAILED",
    message: string,
  ) {
    super(message);
    this.name = "StaffError";
  }
}
