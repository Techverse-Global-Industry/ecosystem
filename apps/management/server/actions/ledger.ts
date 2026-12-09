"use server";
import { revalidatePath } from "next/cache";
import { ForbiddenError } from "@techverse/platform-auth";
import { LedgerError, rejectTransaction, verifyTransaction } from "@techverse/domain-ledger";
import { currentActor } from "../auth.ts";
import { db } from "../db.ts";

export type DecisionState = { error?: string; done?: "VERIFIED" | "REJECTED" } | null;

export async function decideAction(_prev: DecisionState, form: FormData): Promise<DecisionState> {
  const actor = await currentActor();
  const id = String(form.get("transactionId") ?? "");
  const decision = String(form.get("decision") ?? "");
  try {
    if (decision === "verify") await verifyTransaction(db, actor, id);
    else if (decision === "reject")
      await rejectTransaction(db, actor, id, String(form.get("reason") ?? ""));
    else return { error: "Unknown action." };
  } catch (e) {
    if (e instanceof LedgerError || e instanceof ForbiddenError) return { error: e.message };
    throw e;
  }
  revalidatePath("/verification");
  revalidatePath("/");
  return { done: decision === "verify" ? "VERIFIED" : "REJECTED" };
}
