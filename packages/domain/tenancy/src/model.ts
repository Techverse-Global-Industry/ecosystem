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
