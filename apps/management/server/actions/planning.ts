"use server";
import { getT } from "../../i18n/server.ts";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { TaskStatus } from "@techverse/platform-db";
import { assignTask, createTask, moveTask, TASK_STATUSES } from "@techverse/domain-ops";
import { currentActor } from "../auth.ts";
import { db } from "../db.ts";
import { str, toFormState, type FormState } from "./form.ts";

export async function createTaskAction(_p: FormState, f: FormData): Promise<FormState> {
  let id: string;
  try {
    const opt = (k: string) => str(f, k) || undefined;
    const t = await createTask(db, await currentActor(), {
      title: str(f, "title"),
      description: opt("description"),
      priority: (str(f, "priority") || "MEDIUM") as "MEDIUM",
      assigneeId: opt("assigneeId"),
      dueDate: opt("dueDate"),
      planId: opt("planId"),
      businessEntityId: opt("businessEntityId"),
    });
    id = t.id;
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/", "layout");
  redirect(`/planning?task=${id}`);
}

export async function moveTaskAction(_p: FormState, f: FormData): Promise<FormState> {
  const to = str(f, "status") as TaskStatus;
  if (!(TASK_STATUSES as readonly string[]).includes(to))
    return { error: (await getT()).t.planning.unknownStatus };
  try {
    await moveTask(db, await currentActor(), str(f, "id"), to);
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/planning");
  return { ok: (await getT()).t.planning.moved };
}

export async function assignTaskAction(_p: FormState, f: FormData): Promise<FormState> {
  try {
    await assignTask(db, await currentActor(), str(f, "id"), str(f, "assigneeId") || null);
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/planning");
  return { ok: (await getT()).t.planning.assigned };
}
