"use server";
import { getT } from "../../i18n/server.ts";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ForbiddenError } from "@techverse/platform-auth";
import { checkUpload, newObjectKey, UPLOAD_POLICIES } from "@techverse/platform-storage";
import {
  cancelTransaction,
  LedgerError,
  recordTransaction,
  rejectTransaction,
  requestAdjustment,
  submitDraft,
  verifyTransaction,
} from "@techverse/domain-ledger";
import { addComment } from "@techverse/domain-ops";
import { currentActor } from "../auth.ts";
import { db } from "../db.ts";
import { storage } from "../storage.ts";
import { str, toFormState, type FormState } from "./form.ts";

export type DecisionState = { error?: string; done?: "VERIFIED" | "REJECTED" } | null;

const amountOf = (v: string) => v.replace(/[\s\u00a0\u202f]/g, "").replace(",", ".");

function refresh(id?: string) {
  revalidatePath("/", "layout");
  if (id) revalidatePath(`/ledger/${id}`);
}

export async function decideAction(_prev: DecisionState, form: FormData): Promise<DecisionState> {
  const actor = await currentActor();
  const id = String(form.get("transactionId") ?? "");
  const decision = String(form.get("decision") ?? "");
  try {
    if (decision === "verify") await verifyTransaction(db, actor, id);
    else if (decision === "reject")
      await rejectTransaction(db, actor, id, String(form.get("reason") ?? ""));
    else return { error: (await getT()).t.record.unknown };
  } catch (e) {
    if (e instanceof LedgerError) {
      const t = (await getT()).t.decision;
      if (e.code === "SELF_DECISION") return { error: t.errSelf };
      if (e.code === "WRONG_STATE") return { error: t.errState };
      return { error: e.message };
    }
    if (e instanceof ForbiddenError) return { error: e.message };
    throw e;
  }
  refresh(id);
  return { done: decision === "verify" ? "VERIFIED" : "REJECTED" };
}

/** Record income or an expense, with optional evidence files (validated by content, stored privately). */
export async function recordAction(_p: FormState, f: FormData): Promise<FormState> {
  const actor = await currentActor();
  const files = f.getAll("evidence").filter((x): x is File => x instanceof File && x.size > 0);
  if (files.length > 5) return { fieldErrors: { evidence: (await getT()).t.record.maxFiles } };
  const stored: { storageKey: string; contentType: string; sizeBytes: number }[] = [];
  let id: string;
  try {
    for (const file of files) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const c = checkUpload({ name: file.name, bytes }, UPLOAD_POLICIES.evidence);
      if (!c.ok) return { fieldErrors: { evidence: `${file.name}: ${c.message}` } };
      const key = newObjectKey("evidence/management", c.extension);
      await storage.put(key, bytes, c.contentType);
      stored.push({ storageKey: key, contentType: c.contentType, sizeBytes: c.sizeBytes });
    }
    const opt = (k: string) => str(f, k) || undefined;
    const t = await recordTransaction(db, actor, {
      businessEntityId: str(f, "businessEntityId"),
      categoryId: str(f, "categoryId"),
      amount: amountOf(str(f, "amount")),
      occurredOn: str(f, "occurredOn"),
      paymentMethod: opt("paymentMethod"),
      paymentReference: opt("paymentReference"),
      party: opt("party"),
      propertyRefId: opt("propertyRefId"),
      notes: opt("notes"),
      submit: str(f, "intent") !== "draft",
      evidence: stored,
    });
    id = t.id;
  } catch (e) {
    return toFormState(e);
  }
  refresh();
  redirect(`/ledger/${id}`);
}

export async function submitDraftAction(_p: FormState, f: FormData): Promise<FormState> {
  const id = str(f, "id");
  try {
    await submitDraft(db, await currentActor(), id);
  } catch (e) {
    return toFormState(e);
  }
  refresh(id);
  return { ok: (await getT()).t.record.sent };
}

export async function cancelAction(_p: FormState, f: FormData): Promise<FormState> {
  const id = str(f, "id");
  try {
    await cancelTransaction(db, await currentActor(), id, str(f, "reason"));
  } catch (e) {
    return toFormState(e);
  }
  refresh(id);
  return { ok: (await getT()).t.record.cancelled };
}

export async function adjustAction(_p: FormState, f: FormData): Promise<FormState> {
  const id = str(f, "id");
  let adjId: string;
  try {
    adjId = (
      await requestAdjustment(db, await currentActor(), id, {
        amount: amountOf(str(f, "amount")),
        reason: str(f, "reason"),
      })
    ).id;
  } catch (e) {
    return toFormState(e);
  }
  refresh(id);
  redirect(`/ledger/${adjId}`);
}

export async function commentAction(_p: FormState, f: FormData): Promise<FormState> {
  const targetId = str(f, "targetId");
  const targetType = str(f, "targetType");
  if (!["TRANSACTION", "TASK", "PLAN", "BUSINESS_ENTITY"].includes(targetType))
    return { error: (await getT()).t.record.unknownRecord };
  try {
    await addComment(db, await currentActor(), {
      targetType: targetType as "TRANSACTION",
      targetId,
      body: str(f, "body"),
    });
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath(targetType === "TRANSACTION" ? `/ledger/${targetId}` : "/planning");
  return { ok: "Comment added." };
}
