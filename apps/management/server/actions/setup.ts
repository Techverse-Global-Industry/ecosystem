"use server";
import { revalidatePath } from "next/cache";
import { saveBusiness, saveCategory } from "@techverse/domain-ledger";
import { currentActor } from "../auth.ts";
import { db } from "../db.ts";
import { str, toFormState, type FormState } from "./form.ts";

export async function businessAction(_p: FormState, f: FormData): Promise<FormState> {
  try {
    await saveBusiness(db, await currentActor(), str(f, "id") || null, {
      code: str(f, "code"),
      name: str(f, "name"),
      isActive: f.get("isActive") === "on",
    });
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/businesses");
  return { ok: "Saved." };
}

export async function categoryAction(_p: FormState, f: FormData): Promise<FormState> {
  try {
    await saveCategory(db, await currentActor(), str(f, "id") || null, {
      name: str(f, "name"),
      direction: str(f, "direction") === "EXPENSE" ? "EXPENSE" : "INCOME",
      isActive: f.get("isActive") === "on",
    });
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/businesses");
  return { ok: "Saved." };
}
