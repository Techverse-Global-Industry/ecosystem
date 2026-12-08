import type { Db, Tx } from "@techverse/platform-db";
import {
  parseEventPayload,
  type DeliveredEvent,
  type EventType,
} from "@techverse/platform-contracts";

/** A consumer reacts to events inside the delivery transaction. */
export interface Consumer {
  /** Stable name, used for de-duplication. Never rename a deployed consumer. */
  name: string;
  handles: readonly EventType[];
  handle(tx: Tx, event: DeliveredEvent): Promise<void>;
}

export interface DeliveryOptions {
  batchSize?: number;
  maxAttempts?: number;
  /** How long a claimed event stays invisible to other workers. */
  leaseMs?: number;
  now?: () => Date;
  logger?: Pick<Console, "info" | "warn" | "error">;
}

export interface DeliveryReport {
  claimed: number;
  delivered: number;
  failed: number;
  retried: number;
  /** Consumer invocations skipped because they had already processed the event. */
  duplicatesSkipped: number;
}

const backoffMs = (attempt: number) => Math.min(60 * 60_000, 2 ** attempt * 5_000);

/**
 * Deliver due outbox events once. Safe to run concurrently (rows are claimed
 * with FOR UPDATE SKIP LOCKED and leased) and safe to re-run after a crash:
 * each consumer records (consumer, eventId) in platform.ProcessedEvent in the
 * same transaction as its side effects, so a redelivered event is a no-op.
 */
export async function deliverPending(
  db: Db,
  consumers: readonly Consumer[],
  opts: DeliveryOptions = {},
): Promise<DeliveryReport> {
  const {
    batchSize = 25,
    maxAttempts = 8,
    leaseMs = 60_000,
    now = () => new Date(),
    logger = console,
  } = opts;
  const report: DeliveryReport = {
    claimed: 0,
    delivered: 0,
    failed: 0,
    retried: 0,
    duplicatesSkipped: 0,
  };

  // 1. Claim a batch: lock, bump attempts, push nextAttemptAt out by the lease.
  const claimed = await db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM "platform"."OutboxEvent"
      WHERE status = 'PENDING' AND "nextAttemptAt" <= ${now()}
      ORDER BY "occurredAt", id
      LIMIT ${batchSize}
      FOR UPDATE SKIP LOCKED`;
    if (rows.length === 0) return [];
    const ids = rows.map((r) => r.id);
    await tx.outboxEvent.updateMany({
      where: { id: { in: ids } },
      data: { attempts: { increment: 1 }, nextAttemptAt: new Date(now().getTime() + leaseMs) },
    });
    return tx.outboxEvent.findMany({
      where: { id: { in: ids } },
      orderBy: [{ occurredAt: "asc" }, { id: "asc" }],
    });
  });
  report.claimed = claimed.length;

  // 2. Process each event in its own transaction.
  for (const row of claimed) {
    try {
      const event: DeliveredEvent = {
        id: row.id,
        type: row.type as EventType,
        version: row.version as never,
        sourceApp: row.sourceApp,
        idempotencyKey: row.idempotencyKey,
        occurredAt: row.occurredAt,
        payload: parseEventPayload(row.type as EventType, row.version as never, row.payload),
      };
      await db.$transaction(async (tx) => {
        for (const consumer of consumers) {
          if (!consumer.handles.includes(event.type)) continue;
          const inserted = await tx.processedEvent.createMany({
            data: [{ consumer: consumer.name, eventId: event.id }],
            skipDuplicates: true,
          });
          if (inserted.count === 0) {
            report.duplicatesSkipped++;
            continue;
          }
          await consumer.handle(tx, event);
        }
        await tx.outboxEvent.update({
          where: { id: row.id },
          data: { status: "DELIVERED", deliveredAt: now(), lastError: null },
        });
      });
      report.delivered++;
      logger.info?.(`[outbox] delivered ${row.type} v${row.version} ${row.id}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const giveUp = row.attempts >= maxAttempts;
      await db.outboxEvent.update({
        where: { id: row.id },
        data: {
          lastError: message.slice(0, 2000),
          status: giveUp ? "FAILED" : "PENDING",
          nextAttemptAt: new Date(now().getTime() + backoffMs(row.attempts)),
        },
      });
      if (giveUp) report.failed++;
      else report.retried++;
      logger.error?.(`[outbox] ${giveUp ? "FAILED" : "retry"} ${row.type} ${row.id}: ${message}`);
    }
  }
  return report;
}
