/**
 * @techverse/domain-property — properties, units/rooms, media, agents,
 * availability checks and the request basket. The ONLY public entry point.
 */
export * as policies from "./policies.ts";
export {
  searchListings,
  getListing,
  areaSummary,
  publishedListingsByIds,
  submitPropertyRequest,
  listMyRequests,
  getRequestForCustomer,
  listRequestsForAdmin,
  getRequestForAdmin,
  advanceRequest,
  recordAvailabilityCheck,
  setUnitAvailability,
  listListingsForAdmin,
  getListingForAdmin,
  saveListing,
  confirmListing,
  addListingMedia,
  authorizeListingPhoto,
  listAgents,
  saveAgent,
  staleListings,
  type PublicListing,
} from "./service.ts";
export {
  PROPERTY_TYPES,
  TYPE_LABEL,
  REQUEST_TRANSITIONS,
  outcomeFor,
  publicSourceLabel,
  publicAvailabilityLabel,
  publicAvailability,
  type PublicAvailability,
  ListingSearch,
  RequestInput,
  ListingInput,
  AgentInput,
  PropertyError,
} from "./model.ts";
