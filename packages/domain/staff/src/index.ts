/** Public entry point of the staff domain (D-066). */
export {
  STAFF_ROLES,
  STAFF_MANAGER,
  SETUP_LINK_TTL_SECONDS,
  AddStaffInput,
  StaffError,
  type StaffRole,
} from "./model.ts";
export {
  listStaff,
  addStaff,
  removeStaff,
  createStaffSetupLink,
  issueSetPasswordLink,
  type SetupLinkOptions,
} from "./service.ts";
import * as policies from "./policies.ts";
export { policies };
