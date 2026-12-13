"use server";
import { redirect } from "next/navigation";
import { DomainError, submitManualRentPayment } from "@techverse/domain-tenancy";
import { fmt } from "@techverse/ui";
import { checkUpload, newObjectKey, UPLOAD_POLICIES } from "@techverse/platform-storage";
import { currentActor } from "../auth.ts";
import { db } from "../db.ts";
import { storage } from "../storage.ts";
import { str, toFormState, type FormState } from "./form.ts";
import { getT } from "../../i18n/server.ts";

export async function payRentAction(_p: FormState, f: FormData): Promise<FormState> {
  const actor = await currentActor();
  const files = f.getAll("evidence").filter((x): x is File => x instanceof File && x.size > 0);
  if (files.length === 0) return { fieldErrors: { evidence: (await getT()).t.pay.attach } };
  const stored: { storageKey: string; contentType: string; sizeBytes: number }[] = [];
  for (const file of files.slice(0, 3)) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const c = checkUpload({ name: file.name, bytes }, UPLOAD_POLICIES.evidence);
    if (!c.ok) return { fieldErrors: { evidence: `${file.name}: ${c.message}` } };
    const key = newObjectKey("evidence/housing", c.extension);
    await storage.put(key, bytes, c.contentType);
    stored.push({ storageKey: key, contentType: c.contentType, sizeBytes: c.sizeBytes });
  }
  try {
    await submitManualRentPayment(db, actor, {
      tenancyId: str(f, "tenancyId"),
      months: Number(str(f, "months")),
      currency: str(f, "currency") === "NGN" ? "NGN" : "XOF",
      paidAmount: str(f, "paidAmount").replace(/[\s\u202f.,₦]/g, "") || undefined,
      paidAt: new Date(
        `${str(f, "paidOn") || new Date().toISOString().slice(0, 10)}T12:00:00+01:00`,
      ),
      method: str(f, "method") as "MOBILE_MONEY",
      payerReference: str(f, "payerReference") || null,
      evidence: stored,
    });
  } catch (e) {
    await Promise.all(stored.map((s) => storage.delete(s.storageKey)));
    // The tenant sees errors in their language: the code decides the wording.
    if (e instanceof DomainError) {
      const t = (await getT()).t.pay;
      const byCode: Record<string, string> = {
        PAYMENT_PENDING: t.errPending,
        INVALID_MONTHS: t.errMonths,
        NAIRA_UNAVAILABLE: t.errNairaOff,
        TENANCY_NOT_ACTIVE: t.errNotActive,
        AMOUNT_MISMATCH: fmt(t.errNairaShort, {
          naira: `₦${Number(e.params.naira ?? 0).toLocaleString("fr-FR")}`,
        }),
      };
      if (byCode[e.code]) return { error: byCode[e.code] };
    }
    return toFormState(e);
  }
  redirect("/tenant?paid=1");
}
