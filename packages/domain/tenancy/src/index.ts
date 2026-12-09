/**
 * @techverse/domain-tenancy — tenants, QR onboarding, tenancies, rent payments,
 * receipts and documents. This file is the ONLY public entry point of the package.
 */
export { submitManualRentPayment } from "./service.ts";
export {
  DomainError,
  RENT_PAYMENT_TRANSITIONS,
  TENANCY_TRANSITIONS,
  canTransition,
  type SubmitManualRentPaymentInput,
  type EvidenceUpload,
} from "./model.ts";
export * as policies from "./policies.ts";
