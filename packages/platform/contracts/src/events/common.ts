import { z } from "zod";

export const SourceApp = z.enum(["TECHVERSE", "HOUSING", "MANAGEMENT"]);
export type SourceApp = z.infer<typeof SourceApp>;

/** Money travels as a decimal string to avoid float rounding, e.g. "45000.00". */
export const Money = z.object({
  amount: z.string().regex(/^\d{1,16}(\.\d{1,2})?$/, "decimal string with up to 2 places"),
  currency: z.string().length(3),
});
export type Money = z.infer<typeof Money>;

export const ActorRef = z.object({
  userId: z.uuid().nullable(),
  label: z.string().min(1),
});
export type ActorRef = z.infer<typeof ActorRef>;

export const FileRef = z.object({
  storageKey: z.string().min(1),
  contentType: z.string().min(1),
  sizeBytes: z.number().int().nonnegative(),
});
export type FileRef = z.infer<typeof FileRef>;
