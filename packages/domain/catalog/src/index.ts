/**
 * @techverse/domain-catalog — Projects/Resources marketplace: catalogue,
 * orders, manual payments, entitlements, secure downloads, plus TechVerse's
 * published content. This file is the ONLY public entry point of the package.
 */
export * as policies from "./policies.ts";
export {
  searchCatalog,
  getProjectForViewer,
  startOrder,
  getOrderForCustomer,
  submitOrderPayment,
  listMyOrders,
  authorizeDownload,
  authorizeEvidence,
  getReceipt,
  applyPaymentVerified,
  applyPaymentRejected,
  catalogPaymentResultsConsumer,
  catalogRateConsumer,
  nairaRate,
  listProjectsForAdmin,
  saveProject,
  addProjectFile,
  getProjectForAdmin,
  catalogFacets,
  listTaxonomy,
  saveDepartment,
  saveProjectCategory,
} from "./service.ts";
export {
  listProducts,
  getProduct,
  listServices,
  listCourses,
  listCommunityLinks,
  activeAnnouncements,
  featuredProjects,
  catalogStats,
} from "./content.ts";
export {
  CatalogError,
  LEVELS,
  LEVEL_LABEL,
  PAGE_SIZE,
  SearchParams,
  SubmitPaymentInput,
  ProjectInput,
  type SearchParams as SearchParamsT,
} from "./model.ts";
export type { ProjectListItem } from "./repository.ts";
