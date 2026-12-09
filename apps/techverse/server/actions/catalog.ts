"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ForbiddenError } from "@techverse/platform-auth";
import { CatalogError, startOrder, submitOrderPayment } from "@techverse/domain-catalog";
import { checkUpload, newObjectKey, UPLOAD_POLICIES } from "@techverse/platform-storage";
import { currentActor } from "../auth.ts";
import { db } from "../db.ts";
import { storage } from "../storage.ts";

export type FormState = { error?: string; fieldErrors?: Record<string, string> } | null;

const message = (e: unknown) =>
  e instanceof CatalogError
    ? e.message
    : e instanceof ForbiddenError
      ? e.message
      : (console.error(e), "Something went wrong. Please try again.");

/** Buy button: start (or resume) an order, then go to its payment page. */
export async function buyAction(projectId: string, slug: string): Promise<void> {
  const actor = await currentActor();
  if (actor.kind !== "user") redirect(`/sign-in?next=${encodeURIComponent(`/projects/${slug}`)}`);
  let reference: string;
  try {
    reference = (await startOrder(db, actor, projectId)).reference;
  } catch (e) {
    if (e instanceof CatalogError && e.code === "ALREADY_OWNED") redirect(`/projects/${slug}`);
    throw e;
  }
  redirect(`/account/orders/${reference}`);
}

/** Manual payment form: validate + store evidence privately, then submit for verification. */
export async function submitPaymentAction(_prev: FormState, form: FormData): Promise<FormState> {
  const actor = await currentActor();
  if (actor.kind !== "user") return { error: "Your session ended. Sign in again." };
  const orderId = String(form.get("orderId") ?? "");
  const reference = String(form.get("orderReference") ?? "");
  const files = form.getAll("evidence").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0)
    return { fieldErrors: { evidence: "Attach a screenshot or receipt of the payment." } };
  if (files.length > 3) return { fieldErrors: { evidence: "Attach at most 3 files." } };

  const stored: { storageKey: string; contentType: string; sizeBytes: number }[] = [];
  for (const f of files) {
    const bytes = new Uint8Array(await f.arrayBuffer());
    const check = checkUpload({ name: f.name, bytes }, UPLOAD_POLICIES.evidence);
    if (!check.ok) return { fieldErrors: { evidence: `${f.name}: ${check.message}` } };
    const key = newObjectKey("evidence/techverse", check.extension);
    await storage.put(key, bytes, check.contentType);
    stored.push({ storageKey: key, contentType: check.contentType, sizeBytes: check.sizeBytes });
  }

  try {
    await submitOrderPayment(db, actor, {
      orderId,
      method: String(form.get("method")) as "MOBILE_MONEY" | "BANK_TRANSFER",
      amount: String(form.get("amount") ?? "").replace(/[\s\u202f.,]/g, ""),
      payerReference: String(form.get("payerReference") ?? ""),
      evidence: stored,
    });
  } catch (e) {
    await Promise.all(stored.map((s) => storage.delete(s.storageKey))); // nothing orphaned
    if (e && typeof e === "object" && "issues" in e) {
      const issues = (e as { issues: { path: (string | number)[]; message: string }[] }).issues;
      return { fieldErrors: Object.fromEntries(issues.map((i) => [String(i.path[0]), i.message])) };
    }
    return { error: message(e) };
  }
  revalidatePath(`/account/orders/${reference}`);
  redirect(`/account/orders/${reference}?submitted=1`);
}
