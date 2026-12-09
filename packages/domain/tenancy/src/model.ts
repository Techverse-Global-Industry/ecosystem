import { z } from "zod";
/** Types and status state machines for the tenancy domain. */
import type { RentPaymentStatus, TenancyStatus } from "@techverse/platform-db";

/** Allowed rent-payment status transitions (spec §14). Anything else is rejected. */
export const RENT_PAYMENT_TRANSITIONS: Record<RentPaymentStatus, readonly RentPaymentStatus[]> = {
  AWAITING_PROVIDER: ["VERIFIED", "FAILED"],
  PENDING_VERIFICATION: ["VERIFIED", "REJECTED"],
  VERIFIED: ["ADJUSTED"],
  REJECTED: [],
  FAILED: [],
  ADJUSTED: [],
};

export const TENANCY_TRANSITIONS: Record<TenancyStatus, readonly TenancyStatus[]> = {
  PENDING_VERIFICATION: ["ACTIVE", "TERMINATED"],
  ACTIVE: ["ENDED", "TERMINATED"],
  ENDED: [],
  TERMINATED: [],
};

export function canTransition<S extends string>(
  map: Record<S, readonly S[]>,
  from: S,
  to: S,
): boolean {
  return map[from].includes(to);
}

export interface EvidenceUpload {
  storageKey: string;
  contentType: string;
  sizeBytes: number;
}

export interface SubmitManualRentPaymentInput {
  tenancyId: string;
  amount: string;
  paidAt: Date;
  periodStart: string; // YYYY-MM-DD
  periodEnd: string; // YYYY-MM-DD
  method: "MOBILE_MONEY" | "BANK_TRANSFER" | "CASH";
  payerReference: string | null;
  evidence: EvidenceUpload[];
}

export class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export const OnboardingInput = z.object({
  token: z.string().regex(/^[a-f0-9]{32}$/, "This QR link isn’t valid"),
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{8,20}$/, "Enter a phone number, e.g. +229 01 97 00 00 00"),
  occupation: z.string().trim().max(120).optional(),
  emergencyContact: z.string().trim().min(5, "Add someone we can reach in an emergency").max(160),
  consent: z.literal(true, { message: "Please confirm the details are correct" }),
});
export type OnboardingInput = z.infer<typeof OnboardingInput>;

export const ApproveOnboardingInput = z.object({
  onboardingId: z.string().uuid(),
  startDate: z.iso.date(),
  rentAmount: z.string().regex(/^\d{1,16}(\.\d{1,2})?$/, "Enter the rent in FCFA"),
  dueDay: z.number().int().min(1).max(28),
});
export type ApproveOnboardingInput = z.infer<typeof ApproveOnboardingInput>;

/** First due date strictly after `after`, on `dueDay` of a month (UTC dates). */
export function nextDueDateAfter(after: Date, dueDay: number): Date {
  const y = after.getUTCFullYear();
  const m = after.getUTCMonth();
  const candidate = new Date(Date.UTC(y, m, dueDay));
  return candidate > after ? candidate : new Date(Date.UTC(y, m + 1, dueDay));
}
