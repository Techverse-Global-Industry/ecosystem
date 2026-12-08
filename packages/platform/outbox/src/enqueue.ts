import type { DbOrTx } from "@techverse/platform-db";
import {
  parseEventPayload,
  type EventType,
  type NewContractEvent,
} from "@techverse/platform-contracts";

/**
 * Write an event to the outbox. MUST be called with the transaction client of
 * the business change so both commit (or roll back) together.
 */
export async function enqueue<T extends EventType>(
  tx: DbOrTx,
  event: NewContractEvent<T>,
): Promise<{ id: string }> {
  const payload = parseEventPayload(event.type, event.version, event.payload);
  const row = await tx.outboxEvent.create({
    data: {
      type: event.type,
      version: event.version,
      sourceApp: event.sourceApp,
      idempotencyKey: event.idempotencyKey,
      payload: payload as object,
    },
    select: { id: true },
  });
  return row;
}
