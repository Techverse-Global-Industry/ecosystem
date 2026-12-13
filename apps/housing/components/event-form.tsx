import { getT } from "../i18n/server.ts";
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

export async function EventForm({ event }: { event: E | null }) {
  const { t } = await getT();
  const c = t.creator;
  return (
    <ActionForm
      action={saveEventAction}
      submit={event ? c.saveDraft : c.createDraft}
      className="grid gap-4 sm:grid-cols-2"
    >
      {event && <input type="hidden" name="id" value={event.id} />}
      <Field label={c.titleField} required className="sm:col-span-2">
        {({ id }) => <Input id={id} name="title" defaultValue={event?.title} />}
      </Field>
      <Field label={c.organiser} required>
        {({ id }) => <Input id={id} name="organizer" defaultValue={event?.organizer} />}
      </Field>
      <Field label={c.registration}>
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
      <Field label={c.starts} required>
        {({ id }) => (
          <Input
            id={id}
            name="startsAt"
            type="datetime-local"
            defaultValue={local(event?.startsAt)}
          />
        )}
      </Field>
      <Field label={c.ends}>
        {({ id }) => (
          <Input id={id} name="endsAt" type="datetime-local" defaultValue={local(event?.endsAt)} />
        )}
      </Field>
      <Field label={c.country}>
        {({ id }) => (
          <Select
            id={id}
            name="country"
            defaultValue={event?.country === "ZZ" ? "OTHER" : (event?.country ?? "BJ")}
          >
            {(["BJ", "NG", "TG", "GH"] as const).map((k) => (
              <option key={k} value={k}>
                {t.countries[k]}
              </option>
            ))}
            <option value="OTHER">{c.other}</option>
          </Select>
        )}
      </Field>
      <Field label={c.city} required>
        {({ id }) => <Input id={id} name="city" defaultValue={event?.city} />}
      </Field>
      <Field label={c.venue} required className="sm:col-span-2">
        {({ id }) => <Input id={id} name="venue" defaultValue={event?.venue} />}
      </Field>
      <Field label={c.description} required className="sm:col-span-2">
        {({ id }) => (
          <Textarea id={id} name="description" rows={6} defaultValue={event?.description} />
        )}
      </Field>
    </ActionForm>
  );
}
