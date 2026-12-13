import type { Consumer } from "@techverse/platform-outbox";
import {
  housingSnapshotConsumer,
  incomingPaymentsConsumer,
  receiptLinksConsumer,
} from "@techverse/domain-ledger";
import { catalogPaymentResultsConsumer, catalogRateConsumer } from "@techverse/domain-catalog";
import { eventProjectionConsumer } from "@techverse/domain-events";
import { housingRateConsumer, rentPaymentResultsConsumer } from "@techverse/domain-tenancy";

/**
 * Every outbox consumer, wired here (the worker is the only place that knows
 * all of them). Consumers come from domain packages' public entry points.
 */
export const consumers: readonly Consumer[] = [
  incomingPaymentsConsumer, // payment.submitted → TG Management pending transaction
  catalogPaymentResultsConsumer, // payment.verified/rejected (TechVerse) → entitlement + receipt
  receiptLinksConsumer, // receipt.issued → TG Management receipt reference
  eventProjectionConsumer, // event.approved (TG Housing) → TechVerse event
  rentPaymentResultsConsumer, // payment.verified/rejected (TG Housing) → rent receipt, next due date
  housingSnapshotConsumer, // housing.snapshot → TG Management dashboard (occupancy, overdue rent)
  catalogRateConsumer, // exchange-rate.set → TechVerse's naira rate (D-071)
  housingRateConsumer, // exchange-rate.set → TG Housing's naira rate (D-071)
];
