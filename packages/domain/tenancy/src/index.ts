/**
 * @techverse/domain-tenancy — tenants, QR onboarding, tenancies, rent payments,
 * receipts and documents. This file is the ONLY public entry point of the package.
 */
export * as policies from "./policies.ts";
export { submitManualRentPayment, housingNairaRate, housingRateConsumer } from "./service.ts";
export {
  issueUnitQr,
  resolveQr,
  getQrForPrint,
  submitOnboarding,
  myOnboardings,
  listOnboardingQueue,
  approveOnboarding,
  rejectOnboarding,
} from "./onboarding.ts";
export {
  getTenantDashboard,
  getRentReceipt,
  authorizeEvidenceForTenantOrAdmin,
  listTenanciesForAdmin,
  applyRentPaymentVerified,
  applyRentPaymentRejected,
  rentPaymentResultsConsumer,
} from "./portal.ts";
export {
  DomainError,
  RENT_PAYMENT_TRANSITIONS,
  TENANCY_TRANSITIONS,
  canTransition,
  nextDueDateAfter,
  nextPeriodStart,
  rentPeriod,
  MAX_MONTHS_PER_PAYMENT,
  OnboardingInput,
  ApproveOnboardingInput,
  type SubmitManualRentPaymentInput,
  type EvidenceUpload,
} from "./model.ts";
export { buildHousingSnapshot, publishHousingSnapshot } from "./snapshot.ts";
export {
  RENT_REMINDER_STAGES,
  REMINDER_SEND_FROM_HOUR,
  beninToday,
  reminderStageFor,
  reminderMessage,
  sendDueRentReminders,
  listRentReminderLog,
  type RentReminderRun,
} from "./reminders.ts";
