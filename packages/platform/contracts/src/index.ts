/**
 * @techverse/platform-contracts — versioned zod schemas for every cross-app
 * event and API type. This file is the ONLY public entry point of the package.
 */
export * from "./events/common.ts";
export * from "./events/payment-submitted.ts";
export * from "./events/payment-verified.ts";
export * from "./events/project-purchased.ts";
export * from "./events/event-approved.ts";
export * from "./events/receipt-issued.ts";
export * from "./events/housing-snapshot.ts";
export * from "./events/exchange-rate-set.ts";
export * from "./registry.ts";
