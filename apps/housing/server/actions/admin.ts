"use server";
import { getT } from "../../i18n/server.ts";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  addListingMedia,
  advanceRequest,
  confirmListing,
  recordAvailabilityCheck,
  saveAgent,
  saveListing,
  setUnitAvailability,
} from "@techverse/domain-property";
import { approveOnboarding, issueUnitQr, rejectOnboarding } from "@techverse/domain-tenancy";
import { reviewEvent } from "@techverse/domain-events";
import { checkUpload, newObjectKey, UPLOAD_POLICIES } from "@techverse/platform-storage";
import { currentActor } from "../auth.ts";
import { db } from "../db.ts";
import { storage } from "../storage.ts";
import { orNull, str, toFormState, type FormState } from "./form.ts";

const int = (v: string) => (v === "" ? null : Number(v));

export async function advanceRequestAction(_p: FormState, f: FormData): Promise<FormState> {
  try {
    await advanceRequest(
      db,
      await currentActor(),
      str(f, "requestId"),
      str(f, "to") as "REVIEWING",
      str(f, "note") || undefined,
    );
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath(`/admin/requests/${str(f, "requestId")}`);
  return { ok: (await getT()).t.admin.updated };
}

export async function recordCheckAction(_p: FormState, f: FormData): Promise<FormState> {
  try {
    await recordAvailabilityCheck(db, await currentActor(), {
      itemId: str(f, "itemId"),
      result: str(f, "result") as "AVAILABLE",
      agentId: orNull(str(f, "agentId")),
      notes: str(f, "notes") || undefined,
    });
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath(`/admin/requests/${str(f, "requestId")}`);
  return { ok: (await getT()).t.admin.recorded };
}

export async function unitStatusAction(
  unitId: string,
  propertyId: string,
  availability: "AVAILABLE" | "OCCUPIED" | "UNAVAILABLE",
): Promise<void> {
  await setUnitAvailability(db, await currentActor(), unitId, availability);
  revalidatePath(`/admin/listings/${propertyId}`);
  revalidatePath("/listings");
}

export async function saveListingAction(_p: FormState, f: FormData): Promise<FormState> {
  let id: string;
  try {
    const p = await saveListing(db, await currentActor(), orNull(str(f, "id")), {
      title: str(f, "title"),
      description: str(f, "description"),
      type: str(f, "type") as "APARTMENT",
      bedrooms: int(str(f, "bedrooms")),
      bathrooms: int(str(f, "bathrooms")),
      city: str(f, "city"),
      area: str(f, "area"),
      addressPrivate: orNull(str(f, "addressPrivate")),
      price: str(f, "price").replace(/[\s\u202f]/g, ""),
      pricePeriod: str(f, "pricePeriod") as "month",
      source: str(f, "source") as "DIRECT",
      agentId: orNull(str(f, "agentId")),
      amenities: str(f, "amenities")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      listingStatus: str(f, "listingStatus") as "DRAFT",
      isTgControlled: f.get("isTgControlled") === "on",
    });
    id = p.id;
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/listings");
  redirect(`/admin/listings/${id}?saved=1`);
}

export async function confirmListingAction(_p: FormState, f: FormData): Promise<FormState> {
  try {
    await confirmListing(
      db,
      await currentActor(),
      str(f, "propertyId"),
      str(f, "result") as "AVAILABLE",
      str(f, "notes") || undefined,
    );
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath(`/admin/listings/${str(f, "propertyId")}`);
  return { ok: (await getT()).t.admin.listingVerified };
}

export async function addMediaAction(_p: FormState, f: FormData): Promise<FormState> {
  const propertyId = str(f, "propertyId");
  const streamId = str(f, "streamId");
  const file = f.get("photo");
  try {
    if (file instanceof File && file.size > 0) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const c = checkUpload({ name: file.name, bytes }, UPLOAD_POLICIES.image);
      if (!c.ok) return { fieldErrors: { photo: c.message } };
      const key = newObjectKey("listings/photos", c.extension);
      await storage.put(key, bytes, c.contentType);
      await addListingMedia(db, await currentActor(), propertyId, {
        kind: "PHOTO",
        storageKey: key,
        caption: str(f, "caption") || null,
      });
    } else if (streamId) {
      await addListingMedia(db, await currentActor(), propertyId, {
        kind: "VIDEO",
        streamId,
        caption: str(f, "caption") || null,
      });
    } else return { error: (await getT()).t.admin.choosePhoto };
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath(`/admin/listings/${propertyId}`);
  return { ok: (await getT()).t.admin.mediaAdded };
}

export async function issueQrAction(unitId: string, propertyId: string): Promise<void> {
  await issueUnitQr(db, await currentActor(), unitId);
  revalidatePath(`/admin/listings/${propertyId}`);
}

export async function saveAgentAction(_p: FormState, f: FormData): Promise<FormState> {
  try {
    await saveAgent(db, await currentActor(), orNull(str(f, "id")), {
      name: str(f, "name"),
      phone: str(f, "phone"),
      whatsapp: orNull(str(f, "whatsapp")),
      email: orNull(str(f, "email")),
      notes: orNull(str(f, "notes")),
      commissionTerms: orNull(str(f, "commissionTerms")),
      isActive: f.get("isActive") === "on",
    });
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/admin/agents");
  return { ok: (await getT()).t.admin.saved };
}

export async function reviewOnboardingAction(_p: FormState, f: FormData): Promise<FormState> {
  try {
    if (str(f, "decision") === "approve") {
      await approveOnboarding(db, await currentActor(), {
        onboardingId: str(f, "onboardingId"),
        startDate: str(f, "startDate"),
        rentAmount: str(f, "rentAmount").replace(/[\s\u202f]/g, ""),
        dueDay: Number(str(f, "dueDay")),
        nextDueDate: str(f, "nextDueDate") || undefined,
      });
    } else {
      await rejectOnboarding(db, await currentActor(), str(f, "onboardingId"), str(f, "reason"));
    }
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/admin/onboarding");
  return { ok: str(f, "decision") === "approve" ? "Tenancy linked." : "Rejected." };
}

export async function reviewEventAction(_p: FormState, f: FormData): Promise<FormState> {
  try {
    const approve = str(f, "decision") === "approve";
    await reviewEvent(
      db,
      await currentActor(),
      str(f, "eventId"),
      approve ? { approve: true } : { approve: false, reason: str(f, "reason") },
    );
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/admin/events");
  revalidatePath("/events");
  return { ok: (await getT()).t.admin.done };
}
