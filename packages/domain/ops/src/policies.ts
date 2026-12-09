/** Planning module and record-attached comments (spec §24, §27): TG Management admins only. */
import { actsAs, type Actor } from "@techverse/platform-auth";

const isAdmin = (a: Actor) => actsAs(a, "MANAGEMENT", "MANAGEMENT_ADMIN");

export const canUsePlanning = (a: Actor) => isAdmin(a);
export const canComment = (a: Actor) => isAdmin(a);
/** Comments are part of the record: nobody deletes them (the DB role cannot either). */
export const canDeleteComment = (_a: Actor) => false;
