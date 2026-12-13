"use server";
import { getT } from "../../i18n/server.ts";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  addProjectFile,
  CatalogError,
  saveDepartment,
  saveProject,
  saveProjectCategory,
} from "@techverse/domain-catalog";
import { ForbiddenError } from "@techverse/platform-auth";
import { checkUpload, newObjectKey, UPLOAD_POLICIES } from "@techverse/platform-storage";
import { currentActor } from "../auth.ts";
import { db } from "../db.ts";
import { storage } from "../storage.ts";
import type { FormState } from "./catalog.ts";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const orNull = (v: string) => (v === "" ? null : v);

export async function saveProjectAction(_prev: FormState, form: FormData): Promise<FormState> {
  const actor = await currentActor();
  const id = orNull(str(form, "id"));
  let saved: { id: string };
  try {
    saved = await saveProject(db, actor, id, {
      title: str(form, "title"),
      description: str(form, "description"),
      departmentId: str(form, "departmentId"),
      categoryId: str(form, "categoryId"),
      level: str(form, "level") as never,
      tags: str(form, "tags")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      year: str(form, "year") ? Number(str(form, "year")) : null,
      version: orNull(str(form, "version")),
      previewText: orNull(str(form, "previewText")),
      price: str(form, "price").replace(/[\s\u202f]/g, ""),
      status: str(form, "status") as never,
      supportContact: orNull(str(form, "supportContact")),
    });
  } catch (e) {
    if (e && typeof e === "object" && "issues" in e) {
      return {
        fieldErrors: Object.fromEntries(
          (e as { issues: { path: (string | number)[]; message: string }[] }).issues.map((i) => [
            String(i.path[0]),
            i.message,
          ]),
        ),
      };
    }
    if (e instanceof ForbiddenError || e instanceof CatalogError) return { error: e.message };
    throw e;
  }
  revalidatePath("/projects");
  redirect(`/admin/projects/${saved.id}?saved=1`);
}

export async function uploadProjectFileAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const actor = await currentActor();
  const projectId = str(form, "projectId");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0)
    return { fieldErrors: { file: (await getT()).t.admin.chooseFile } };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = checkUpload({ name: file.name, bytes }, UPLOAD_POLICIES.projectFile);
  if (!check.ok) return { fieldErrors: { file: check.message } };
  const key = newObjectKey("projects/files", check.extension);
  await storage.put(key, bytes, check.contentType);
  try {
    await addProjectFile(db, actor, projectId, {
      fileName: check.safeName,
      storageKey: key,
      contentType: check.contentType,
      sizeBytes: check.sizeBytes,
    });
  } catch (e) {
    await storage.delete(key);
    if (e instanceof ForbiddenError) return { error: e.message };
    throw e;
  }
  revalidatePath(`/admin/projects/${projectId}`);
  return null;
}

export type TaxonomyState = { error?: string; ok?: string } | null;

function taxonomyError(e: unknown): TaxonomyState {
  if (e && typeof e === "object" && "issues" in e)
    return {
      error: (e as { issues: { message: string }[] }).issues[0]?.message ?? "Check the name.",
    };
  if (e instanceof ForbiddenError || e instanceof CatalogError) return { error: e.message };
  throw e;
}

export async function saveDepartmentAction(
  _p: TaxonomyState,
  form: FormData,
): Promise<TaxonomyState> {
  try {
    await saveDepartment(db, await currentActor(), orNull(str(form, "id")), {
      name: str(form, "name"),
      faculty: orNull(str(form, "faculty")),
    });
  } catch (e) {
    return taxonomyError(e);
  }
  revalidatePath("/admin/categories");
  revalidatePath("/projects");
  return { ok: "Saved." };
}

export async function saveCategoryAction(
  _p: TaxonomyState,
  form: FormData,
): Promise<TaxonomyState> {
  try {
    await saveProjectCategory(db, await currentActor(), orNull(str(form, "id")), {
      name: str(form, "name"),
    });
  } catch (e) {
    return taxonomyError(e);
  }
  revalidatePath("/admin/categories");
  revalidatePath("/projects");
  return { ok: "Saved." };
}
