/** Data access for the ledger domain, through @techverse/platform-db. */
import type { DbOrTx } from "@techverse/platform-db";

export async function getBusinessByCode(db: DbOrTx, code: string) {
  const b = await db.businessEntity.findUnique({ where: { code } });
  if (!b) throw new Error(`Business entity ${code} is not configured`);
  return b;
}

export async function getCategoryBySlug(db: DbOrTx, slug: string) {
  const c = await db.transactionCategory.findUnique({ where: { slug } });
  if (!c) throw new Error(`Transaction category ${slug} is not configured`);
  return c;
}
