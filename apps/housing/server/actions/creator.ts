"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { saveEventDraft, submitEvent } from "@techverse/domain-events";
import { currentActor } from "../auth.ts";
import { db } from "../db.ts";
import { orNull, str, toFormState, type FormState } from "./form.ts";

export async function saveEventAction(_p: FormState, f: FormData): Promise<FormState> {
  let id: string;
  try {
    const e = await saveEventDraft(db, await currentActor(), orNull(str(f, "id")), {
      title: str(f, "title"),
      organizer: str(f, "organizer"),
      startsAt: str(f, "startsAt"),
      endsAt: str(f, "endsAt"),
      country: str(f, "country") as "BJ",
      city: str(f, "city"),
      venue: str(f, "venue"),
      description: str(f, "description"),
      registrationUrl: str(f, "registrationUrl"),
    });
    id = e.id;
  } catch (e) {
    return toFormState(e);
  }
  revalidatePath("/creator");
  redirect(`/creator/events/${id}?saved=1`);
}

export async function submitEventAction(id: string): Promise<void> {
  await submitEvent(db, await currentActor(), id);
  revalidatePath("/creator");
  redirect(`/creator/events/${id}?submitted=1`);
}
