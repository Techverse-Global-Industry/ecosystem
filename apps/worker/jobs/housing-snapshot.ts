import type { Db } from "@techverse/platform-db";
import { publishHousingSnapshot } from "@techverse/domain-tenancy";

/** Job: publish TG Housing occupancy and overdue rent for TG Management's dashboard. */
export function housingSnapshot(db: Db, now?: Date) {
  return publishHousingSnapshot(db, now);
}
