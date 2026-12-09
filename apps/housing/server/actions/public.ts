"use server";
import { redirect } from "next/navigation";
import { submitPropertyRequest } from "@techverse/domain-property";
import { submitOnboarding } from "@techverse/domain-tenancy";
import { currentActor } from "../auth.ts";
import { db } from "../db.ts";
import { str, toFormState, type FormState } from "./form.ts";

export async function submitRequestAction(_p: FormState, f: FormData): Promise<FormState> {
  let ref: string;
  try {
    const r = await submitPropertyRequest(db, await currentActor(), {
      propertyIds: f.getAll("propertyId").map(String),
      contactName: str(f, "contactName"),
      contactPhone: str(f, "contactPhone"),
      contactEmail: str(f, "contactEmail"),
      preferredContact: str(f, "preferredContact") as "WHATSAPP",
      notes: str(f, "notes"),
    });
    ref = r.reference;
  } catch (e) {
    return toFormState(e);
  }
  redirect(`/request/sent?ref=${encodeURIComponent(ref)}`);
}

export async function submitOnboardingAction(_p: FormState, f: FormData): Promise<FormState> {
  try {
    await submitOnboarding(db, await currentActor(), {
      token: str(f, "token"),
      fullName: str(f, "fullName"),
      phone: str(f, "phone"),
      occupation: str(f, "occupation") || undefined,
      emergencyContact: str(f, "emergencyContact"),
      consent: f.get("consent") === "on" ? true : (false as unknown as true),
    });
  } catch (e) {
    return toFormState(e);
  }
  redirect("/welcome?submitted=1");
}
