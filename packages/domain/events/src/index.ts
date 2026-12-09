/**
 * @techverse/domain-events — event drafts, approval and publication (TechVerse + TG Housing).
 * This file is the ONLY public entry point of the package.
 */
export * as policies from "./policies.ts";
export {
  listPublicEvents,
  getPublicEvent,
  activeHighlight,
  eventProjectionConsumer,
} from "./service.ts";
