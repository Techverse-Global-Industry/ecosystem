import type { Consumer } from "@techverse/platform-outbox";
import { incomingPaymentsConsumer } from "@techverse/domain-ledger";

/**
 * Every outbox consumer, wired here (the worker is the only place that knows
 * all of them). Consumers come from domain packages' public entry points.
 */
export const consumers: readonly Consumer[] = [
  incomingPaymentsConsumer,
  // Checkpoint 4–6: tenancy.payment-verified, catalog.payment-verified,
  // techverse event projection (event.approved), ledger receipt links (receipt.issued).
];
