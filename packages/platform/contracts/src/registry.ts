import type { z } from "zod";
import { SourceApp } from "./events/common.ts";
import { EventApprovedV1 } from "./events/event-approved.ts";
import { PaymentSubmittedV1 } from "./events/payment-submitted.ts";
import { PaymentRejectedV1, PaymentVerifiedV1 } from "./events/payment-verified.ts";
import { ProjectPurchasedV1 } from "./events/project-purchased.ts";
import { ReceiptIssuedV1 } from "./events/receipt-issued.ts";
import { HousingSnapshotV1 } from "./events/housing-snapshot.ts";
import { ExchangeRateSetV1 } from "./events/exchange-rate-set.ts";

/**
 * Every cross-app event, keyed by type, then version. Adding a breaking change
 * means adding a new version next to the old one, never editing it in place.
 */
export const contracts = {
  "payment.submitted": { 1: PaymentSubmittedV1 },
  "payment.verified": { 1: PaymentVerifiedV1 },
  "payment.rejected": { 1: PaymentRejectedV1 },
  "project.purchased": { 1: ProjectPurchasedV1 },
  "event.approved": { 1: EventApprovedV1 },
  "receipt.issued": { 1: ReceiptIssuedV1 },
  "housing.snapshot": { 1: HousingSnapshotV1 },
  "exchange-rate.set": { 1: ExchangeRateSetV1 },
} as const;

type Contracts = typeof contracts;
export type EventType = keyof Contracts;
export type EventVersion<T extends EventType> = keyof Contracts[T] & number;
export type EventPayload<
  T extends EventType,
  V extends EventVersion<T> = EventVersion<T>,
> = z.infer<Contracts[T][V] & z.ZodType>;

export const eventTypes = Object.keys(contracts) as EventType[];

/** What a producer hands to the outbox. */
export interface NewContractEvent<T extends EventType = EventType> {
  type: T;
  version: EventVersion<T>;
  sourceApp: SourceApp;
  /** Stable key for this business fact, e.g. `payment.submitted:<paymentId>`. */
  idempotencyKey: string;
  payload: EventPayload<T>;
}

/** What a consumer receives from the worker. */
export interface DeliveredEvent<T extends EventType = EventType> extends NewContractEvent<T> {
  id: string;
  occurredAt: Date;
}

export function getContract(type: string, version: number): z.ZodType {
  const byVersion = (contracts as Record<string, Record<number, z.ZodType>>)[type];
  const schema = byVersion?.[version];
  if (!schema) throw new UnknownContractError(type, version);
  return schema;
}

/** Validates a payload against its contract; throws a ZodError when invalid. */
export function parseEventPayload<T extends EventType>(
  type: T,
  version: EventVersion<T>,
  payload: unknown,
): EventPayload<T> {
  return getContract(type, version).parse(payload) as EventPayload<T>;
}

export class UnknownContractError extends Error {
  constructor(type: string, version: number) {
    super(`Unknown contract event ${type} v${version}`);
    this.name = "UnknownContractError";
  }
}

export const SourceAppSchema = SourceApp;
