import { Field, Input, Select, Textarea } from "@techverse/ui";
import { saveEventAction } from "../server/actions/creator.ts";
import { ActionForm } from "./action-form.tsx";

type E = {
  id: string;
  title: string;
  organizer: string;
  startsAt: Date;
  endsAt: Date | null;
  country: string;
  city: string;
  venue: string;
  description: string;
  registrationUrl: string | null;
};
/** datetime-local value in Benin time (WAT, UTC+1). */
const local = (d: Date | null | undefined) =>
  d ? new Date(d.getTime() + 3600_000).toISOString().slice(0, 16) : "";

export function EventForm({ event }: { event: E | null }) {
  return (
    <ActionForm
      action={saveEventAction}
      submit={event ? "Save draft" : "Create draft"}
      className="grid gap-4 sm:grid-cols-2"
    >
      {event && <input type="hidden" name="id" value={event.id} />}
      <Field label="Title" required className="sm:col-span-2">
        {({ id }) => <Input id={id} name="title" defaultValue={event?.title} />}
      </Field>
      <Field label="Organiser" required>
        {({ id }) => <Input id={id} name="organizer" defaultValue={event?.organizer} />}
      </Field>
      <Field label="Registration link">
        {({ id }) => (
          <Input
            id={id}
            name="registrationUrl"
            type="url"
            placeholder="https://…"
            defaultValue={event?.registrationUrl ?? ""}
          />
        )}
      </Field>
      <Field label="Starts (Benin time)" required>
        {({ id }) => (
          <Input
            id={id}
            name="startsAt"
            type="datetime-local"
            defaultValue={local(event?.startsAt)}
          />
        )}
      </Field>
      <Field label="Ends">
        {({ id }) => (
          <Input id={id} name="endsAt" type="datetime-local" defaultValue={local(event?.endsAt)} />
        )}
      </Field>
      <Field label="Country">
        {({ id }) => (
          <Select
            id={id}
            name="country"
            defaultValue={event?.country === "ZZ" ? "OTHER" : (event?.country ?? "BJ")}
          >
            <option value="BJ">Benin</option>
            <option value="NG">Nigeria</option>
            <option value="TG">Togo</option>
            <option value="GH">Ghana</option>
            <option value="OTHER">Other</option>
          </Select>
        )}
      </Field>
      <Field label="City" required>
        {({ id }) => <Input id={id} name="city" defaultValue={event?.city} />}
      </Field>
      <Field label="Venue" required className="sm:col-span-2">
        {({ id }) => <Input id={id} name="venue" defaultValue={event?.venue} />}
      </Field>
      <Field label="Description" required className="sm:col-span-2">
        {({ id }) => (
          <Textarea id={id} name="description" rows={6} defaultValue={event?.description} />
        )}
      </Field>
    </ActionForm>
  );
}
