import { z } from "zod";
import { Money } from "./common.ts";

/** project.purchased v1 — an entitlement was granted after a verified project sale. */
export const ProjectPurchasedV1 = z.object({
  orderId: z.uuid(),
  orderReference: z.string().min(1),
  projectId: z.uuid(),
  projectCode: z.string().min(1),
  customerUserId: z.uuid(),
  entitlementId: z.uuid(),
  money: Money,
  grantedAt: z.iso.datetime(),
});
export type ProjectPurchasedV1 = z.infer<typeof ProjectPurchasedV1>;
