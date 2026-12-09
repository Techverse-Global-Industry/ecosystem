/**
 * @techverse/domain-ledger — business entities, transactions, verification and
 * receipt references. This file is the ONLY public entry point of the package.
 */
export {
  recordIncomingPayment,
  incomingPaymentsConsumer,
  listVerificationQueue,
  listRecentDecisions,
  verifyTransaction,
  rejectTransaction,
  receiptLinksConsumer,
  LedgerError,
} from "./service.ts";
export { TRANSACTION_TRANSITIONS, BUSINESS_FOR_SOURCE, CATEGORY_FOR_KIND } from "./model.ts";
export * as policies from "./policies.ts";
