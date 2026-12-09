import { z } from "zod";
import { Money } from "./common.ts";

/**
 * housing.snapshot v1 — TG Housing's occupancy and overdue rent at a point in
 * time, for TG Management's dashboard (spec §26). TG Management never reads
 * the housing schema directly.
 */
export const HousingSnapshotV1 = z.object({
  capturedAt: z.iso.datetime(),
  units: z.object({
    total: z.number().int().nonnegative(),
    occupied: z.number().int().nonnegative(),
    available: z.number().int().nonnegative(),
  }),
  properties: z.array(
    z.object({
      propertyId: z.uuid(),
      label: z.string(),
      units: z.number().int().nonnegative(),
      occupied: z.number().int().nonnegative(),
    }),
  ),
  overdue: z.array(
    z.object({
      tenancyId: z.uuid(),
      tenancyReference: z.string(),
      tenant: z.string(),
      unit: z.string(),
      dueSince: z.iso.date(),
      rent: Money,
    }),
  ),
  activeTenancies: z.number().int().nonnegative(),
});
export type HousingSnapshotV1 = z.infer<typeof HousingSnapshotV1>;
