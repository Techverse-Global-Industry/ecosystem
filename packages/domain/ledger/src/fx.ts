/**
 * The naira rate (D-071): TG Management admins set how many naira one FCFA buys.
 * Each change is a new row (history is never edited) and is shared with TechVerse
 * and TG Housing as `exchange-rate.set`, so they can show naira prices.
 */
import type { Db } from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import { ensure, type Actor } from "@techverse/platform-auth";
import { Rate } from "@techverse/platform-contracts";
import { enqueue } from "@techverse/platform-outbox";
import { z } from "zod";
import { canManageBusinessSetup, canViewLedger } from "./policies.ts";

export const FX_PAIR = { base: "XOF", quote: "NGN" } as const;

export const SetRateInput = z.object({
  rate: Rate.refine((r) => Number(r) > 0, "The rate must be more than 0"),
  note: z.string().trim().max(200).optional(),
});

export async function currentRate(db: Db, actor: Actor) {
  ensure(canViewLedger(actor));
  const [latest, history] = await Promise.all([
    db.exchangeRate.findFirst({
      where: FX_PAIR,
      orderBy: { createdAt: "desc" },
    }),
    db.exchangeRate.findMany({ where: FX_PAIR, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  return { latest, history };
}

export async function setExchangeRate(db: Db, actor: Actor, raw: z.input<typeof SetRateInput>) {
  ensure(canManageBusinessSetup(actor));
  const input = SetRateInput.parse(raw);
  const admin = actor as Extract<Actor, { kind: "user" }>;
  return db.$transaction(async (tx) => {
    const before = await tx.exchangeRate.findFirst({
      where: FX_PAIR,
      orderBy: { createdAt: "desc" },
    });
    const row = await tx.exchangeRate.create({
      data: {
        ...FX_PAIR,
        rate: input.rate,
        note: input.note || null,
        setById: admin.userId,
        setByLabel: admin.label,
      },
    });
    await writeAudit(tx, {
      app: "MANAGEMENT",
      actor,
      action: "exchange_rate.set",
      targetType: "ExchangeRate",
      targetId: row.id,
      before: before ? { rate: before.rate.toFixed(6) } : undefined,
      after: {
        pair: `${FX_PAIR.base}/${FX_PAIR.quote}`,
        rate: row.rate.toFixed(6),
        note: row.note,
      },
    });
    await enqueue(tx, {
      type: "exchange-rate.set",
      version: 1,
      sourceApp: "MANAGEMENT",
      idempotencyKey: `exchange-rate.set:${row.id}`,
      payload: {
        rateId: row.id,
        ...FX_PAIR,
        rate: row.rate.toFixed(6),
        effectiveAt: row.createdAt.toISOString(),
        setBy: { userId: admin.userId, label: admin.label },
      },
    });
    return row;
  });
}
