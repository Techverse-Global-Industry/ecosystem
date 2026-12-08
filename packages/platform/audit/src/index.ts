/**
 * @techverse/platform-audit — append-only audit log writer.
 * The database enforces append-only (INSERT/SELECT grants + a trigger that
 * rejects UPDATE/DELETE/TRUNCATE). This package only ever inserts.
 * This file is the ONLY public entry point of the package.
 */
import type { AppKey, DbOrTx, Prisma } from "@techverse/platform-db";
import { actorLabel, actorUserId, type Actor } from "@techverse/platform-auth";

export interface AuditEntry {
  app: AppKey;
  actor: Actor;
  action: string;
  targetType: string;
  targetId: string;
  before?: unknown;
  after?: unknown;
  reason?: string;
  ipAddress?: string;
  requestId?: string;
}

const toJson = (v: unknown): Prisma.InputJsonValue | undefined =>
  v === undefined
    ? undefined
    : (JSON.parse(JSON.stringify(v, jsonReplacer)) as Prisma.InputJsonValue);

function jsonReplacer(_key: string, value: unknown) {
  if (typeof value === "bigint") return value.toString();
  return value;
}

/** Write one audit entry. Pass the transaction client so it commits with the change. */
export async function writeAudit(db: DbOrTx, entry: AuditEntry): Promise<void> {
  await db.auditLog.create({
    data: {
      app: entry.app,
      actorUserId: actorUserId(entry.actor),
      actorLabel: actorLabel(entry.actor),
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      before: toJson(entry.before),
      after: toJson(entry.after),
      reason: entry.reason,
      ipAddress: entry.ipAddress,
      requestId: entry.requestId,
    },
  });
}
