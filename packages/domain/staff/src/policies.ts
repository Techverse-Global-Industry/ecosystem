import { actsAs, type Actor, type AppKey } from "@techverse/platform-auth";
import { STAFF_MANAGER } from "./model.ts";

/** Only that app's admins (with 2FA where the role requires it) manage its staff. */
export const canManageStaff = (actor: Actor, app: AppKey) => actsAs(actor, app, STAFF_MANAGER[app]);
