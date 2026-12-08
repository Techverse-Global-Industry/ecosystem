/**
 * @techverse/platform-outbox — transactional outbox: enqueue in the same
 * transaction as the business change; idempotent delivery by the worker.
 * This file is the ONLY public entry point of the package.
 */
export { enqueue } from "./enqueue.ts";
export {
  deliverPending,
  type Consumer,
  type DeliveryOptions,
  type DeliveryReport,
} from "./deliver.ts";
