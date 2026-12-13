import { z } from "zod";
import { ActorRef } from "./common.ts";

/** A rate as a decimal string with up to 6 places, e.g. "2.650000" naira per FCFA. */
export const Rate = z
  .string()
  .regex(/^\d{1,12}(\.\d{1,6})?$/, "decimal string with up to 6 places");

/**
 * exchange-rate.set v1 — TG Management set how many `quote` units one `base`
 * unit buys (e.g. naira per FCFA). TechVerse and TG Housing keep a copy to show
 * prices in that currency (D-071).
 */
export const ExchangeRateSetV1 = z.object({
  rateId: z.uuid(),
  base: z.string().length(3),
  quote: z.string().length(3),
  rate: Rate,
  effectiveAt: z.iso.datetime(),
  setBy: ActorRef,
});
export type ExchangeRateSetV1 = z.infer<typeof ExchangeRateSetV1>;
