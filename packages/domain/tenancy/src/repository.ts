/** Data access for the tenancy domain, through @techverse/platform-db. */
import type { DbOrTx } from "@techverse/platform-db";

export function findTenancyForPayment(db: DbOrTx, tenancyId: string) {
  return db.tenancy.findUnique({
    where: { id: tenancyId },
    include: { tenant: true, unit: { include: { property: true } } },
  });
}
