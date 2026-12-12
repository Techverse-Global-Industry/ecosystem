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
export {
  listMyEvents,
  getEventForEditing,
  saveEventDraft,
  submitEvent,
  listEventsForReview,
  reviewEvent,
  listPublishedHousingEvents,
  getPublishedHousingEvent,
  housingHighlight,
  registerEventCreator,
} from "./housing.ts";
export {
  EventInput,
  EventError,
  MAX_EVENT_CREATORS,
  HIGHLIGHT_DAYS,
  COUNTRY_LABEL,
} from "./model.ts";
