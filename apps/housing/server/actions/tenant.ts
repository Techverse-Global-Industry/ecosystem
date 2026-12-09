"use server";
import { redirect } from "next/navigation";
import { submitManualRentPayment } from "@techverse/domain-tenancy";
import { checkUpload, newObjectKey, UPLOAD_POLICIES } from "@techverse/platform-storage";
import { currentActor } from "../auth.ts";
import { db } from "../db.ts";
import { storage } from "../storage.ts";
import { str, toFormState, type FormState } from "./form.ts";

export async function payRentAction(_p: FormState, f: FormData): Promise<FormState> {
  const actor = await currentActor();
  const files = f.getAll("evidence").filter((x): x is File => x instanceof File && x.size > 0);
  if (files.length === 0)
    return { fieldErrors: { evidence: "Attach a screenshot or receipt of the payment." } };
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
      amount: str(f, "amount").replace(/[\s\u202f.,]/g, ""),
      paidAt: new Date(
        `${str(f, "paidOn") || new Date().toISOString().slice(0, 10)}T12:00:00+01:00`,
      ),
      periodStart: str(f, "periodStart"),
      periodEnd: str(f, "periodEnd"),
      method: str(f, "method") as "MOBILE_MONEY",
      payerReference: str(f, "payerReference") || null,
      evidence: stored,
    });
  } catch (e) {
    await Promise.all(stored.map((s) => storage.delete(s.storageKey)));
    return toFormState(e);
  }
  redirect("/tenant?paid=1");
}
