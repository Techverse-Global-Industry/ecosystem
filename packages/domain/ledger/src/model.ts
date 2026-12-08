/** Types and status state machines for the ledger domain (spec §21). */
import type { TransactionStatus } from "@techverse/platform-db";

export const TRANSACTION_TRANSITIONS: Record<TransactionStatus, readonly TransactionStatus[]> = {
  DRAFT: ["PENDING_VERIFICATION", "CANCELLED"],
  PENDING_VERIFICATION: ["VERIFIED", "REJECTED", "CANCELLED"],
  VERIFIED: ["ADJUSTED"],
  REJECTED: [],
  CANCELLED: [],
  ADJUSTED: [],
};

/** Business entity code per source system (seeded). */
export const BUSINESS_FOR_SOURCE = { HOUSING: "TGH", TECHVERSE: "TVG" } as const;
/** Category slug per payment kind (seeded). */
export const CATEGORY_FOR_KIND = { RENT: "rent", PROJECT_SALE: "project-sales" } as const;
