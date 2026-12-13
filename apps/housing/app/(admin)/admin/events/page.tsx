import { getT } from "../../../../i18n/server.ts";
import type { Metadata } from "next";
import { Field, Textarea, fmt } from "@techverse/ui";
import { listEventsForReview } from "@techverse/domain-events";
import { db } from "../../../../server/db.ts";
import { dateTime } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";
import { reviewEventAction } from "../../../../server/actions/admin.ts";
import { ActionForm } from "../../../../components/action-form.tsx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.admin.eventsTitle };
}

/** Event approval (spec §39): nothing is public until approved here. */
export default async function EventsReview() {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin/events");
  const [events, { t, locale }] = await Promise.all([listEventsForReview(db, actor), getT()]);
  const a = t.admin;
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">{a.eventsTitle}</h1>
        <p className="text-sm text-text-muted">{a.eventsLead}</p>
      </div>
      {events.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-text-muted">
          {a.nothingToReview}
        </p>
      )}
      {events.map((e) => (
        <article key={e.id} className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-display text-lg font-bold">{e.title}</h2>
          <p className="text-sm text-text-muted">
            {dateTime(e.startsAt, locale)} · {e.venue}, {e.city}
            {t.countries[e.country] ? `, ${t.countries[e.country]}` : ""} ·{" "}
            {fmt(a.by, { name: e.creator.displayName, org: e.organizer })}
          </p>
          <p className="mt-3 text-sm whitespace-pre-line">{e.description}</p>
          {e.registrationUrl && (
            <p className="mt-2 text-sm">
              {a.registration}{" "}
              <a
                className="text-accent"
                href={e.registrationUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {e.registrationUrl}
              </a>
            </p>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <ActionForm action={reviewEventAction} submit={a.approve} size="sm">
              <input type="hidden" name="eventId" value={e.id} />
              <input type="hidden" name="decision" value="approve" />
            </ActionForm>
            <ActionForm action={reviewEventAction} submit={a.reject} variant="secondary" size="sm">
              <input type="hidden" name="eventId" value={e.id} />
              <input type="hidden" name="decision" value="reject" />
              <Field label={a.reasonCreator}>
                {({ id }) => <Textarea id={id} name="reason" className="min-h-16" />}
              </Field>
            </ActionForm>
          </div>
        </article>
      ))}
    </div>
  );
}
