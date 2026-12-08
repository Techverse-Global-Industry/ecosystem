import type { Db } from "@techverse/platform-db";
import { deliverPending, type DeliveryOptions } from "@techverse/platform-outbox";
import { consumers } from "../consumers.ts";

/** Job: deliver due outbox events to every consumer. Retries + backoff live in the outbox. */
export function deliverOutbox(db: Db, opts?: DeliveryOptions) {
  return deliverPending(db, consumers, opts);
}
