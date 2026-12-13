/** Types, state machines and search parameters for the marketplace (spec §5). */
import { z } from "zod";

export const ORDER_TRANSITIONS = {
  PENDING_PAYMENT: ["PENDING_VERIFICATION", "CANCELLED"],
  PENDING_VERIFICATION: ["PAID", "PENDING_PAYMENT"], // rejected evidence → customer can resubmit
  PAID: [],
  REJECTED: [],
  CANCELLED: [],
} as const;

export const LEVELS = ["OND", "HND", "BSC", "MSC", "PHD", "PROFESSIONAL", "OTHER"] as const;
export const LEVEL_LABEL: Record<(typeof LEVELS)[number], string> = {
  OND: "OND",
  HND: "HND",
  BSC: "BSc",
  MSC: "MSc",
  PHD: "PhD",
  PROFESSIONAL: "Professional",
  OTHER: "Other",
};

export const PAGE_SIZE = 12;

const optionalInt = z.preprocess(
  (v) => (v === "" || v == null ? undefined : Number(v)),
  z.number().int().min(0).max(100_000_000).optional(),
);

/** Marketplace search: every filter the spec lists (title, department, level, category, price, status). Parsed from URL params. */
export const SearchParams = z.object({
  q: z.preprocess(
    (v) => (typeof v === "string" ? v.trim().slice(0, 100) : undefined),
    z.string().optional(),
  ),
  department: z.string().uuid().optional().catch(undefined),
  level: z.enum(LEVELS).optional().catch(undefined),
  category: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(60)
    .optional()
    .catch(undefined),
  minPrice: optionalInt.catch(undefined),
  maxPrice: optionalInt.catch(undefined),
  status: z.enum(["available", "all"]).default("available").catch("available"),
  sort: z.enum(["newest", "price-asc", "price-desc", "title"]).default("newest").catch("newest"),
  page: z.preprocess((v) => Number(v ?? 1), z.number().int().min(1).max(1000)).catch(1),
});
export type SearchParams = z.infer<typeof SearchParams>;

export const SubmitPaymentInput = z.object({
  orderId: z.string().uuid(),
  method: z.enum(["MOBILE_MONEY", "BANK_TRANSFER"]),
  /** XOF: paid in FCFA (Mobile Money). NGN: paid in naira to the Nigerian account (D-071). */
  currency: z.enum(["XOF", "NGN"]).default("XOF"),
  amount: z.string().regex(/^\d{1,16}(\.\d{1,2})?$/, "Enter the amount you sent, e.g. 15000"),
  payerReference: z
    .string()
    .trim()
    .min(4, "Enter the transaction reference from your payment message")
    .max(80),
  evidence: z
    .array(
      z.object({
        storageKey: z.string().min(1),
        contentType: z.string().min(1),
        sizeBytes: z.number().int().positive(),
      }),
    )
    .min(1, "Attach a screenshot or receipt of the payment")
    .max(3),
});
export type SubmitPaymentInput = z.input<typeof SubmitPaymentInput>;

export const ProjectInput = z.object({
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().min(20).max(5000),
  departmentId: z.string().uuid(),
  categoryId: z.string().uuid(),
  level: z.enum(LEVELS),
  tags: z
    .array(
      z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9+#.-]{1,24}$/),
    )
    .max(12),
  year: z.number().int().min(1990).max(2100).nullable(),
  version: z.string().trim().max(20).nullable(),
  previewText: z.string().trim().max(2000).nullable(),
  price: z.string().regex(/^\d{1,16}(\.\d{1,2})?$/),
  status: z.enum(["DRAFT", "AVAILABLE", "UNAVAILABLE", "ARCHIVED"]),
  supportContact: z.string().trim().max(160).nullable(),
});
export type ProjectInput = z.infer<typeof ProjectInput>;

export class CatalogError extends Error {
  constructor(
    readonly code:
      | "NOT_FOUND"
      | "NOT_AVAILABLE"
      | "ALREADY_OWNED"
      | "WRONG_STATE"
      | "AMOUNT_MISMATCH"
      | "INVALID_INPUT"
      | "DUPLICATE",
    message: string,
    /** Values behind the message, so apps can show it in the visitor's language. */
    readonly params: Record<string, string> = {},
  ) {
    super(message);
    this.name = "CatalogError";
  }
}

/** "15000" / "15000.5" → 1500000n (minor units) so money is compared exactly. */
export function toMinor(amount: string): bigint {
  const [whole, frac = ""] = amount.split(".");
  return BigInt(whole!) * 100n + BigInt((frac + "00").slice(0, 2));
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
