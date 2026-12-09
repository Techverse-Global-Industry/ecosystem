import type { Metadata } from "next";
import { Field, Textarea } from "@techverse/ui";
import { COUNTRY_LABEL, listEventsForReview } from "@techverse/domain-events";
import { db } from "../../../../server/db.ts";
import { dateTime } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";
import { reviewEventAction } from "../../../../server/actions/admin.ts";
import { ActionForm } from "../../../../components/action-form.tsx";

export const metadata: Metadata = { title: "Events to review" };

/** Event approval (spec §39): nothing is public until approved here. */
export default async function EventsReview() {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin/events");
  const events = await listEventsForReview(db, actor);
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Events to review</h1>
        <p className="text-sm text-text-muted">
          Approving publishes the event on TG Housing and TechVerse Global, with a short home-page
          highlight.
        </p>
      </div>
      {events.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-text-muted">
          Nothing to review.
        </p>
      )}
      {events.map((e) => (
        <article key={e.id} className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-display text-lg font-bold">{e.title}</h2>
          <p className="text-sm text-text-muted">
            {dateTime(e.startsAt)} · {e.venue}, {e.city}
            {COUNTRY_LABEL[e.country] ? `, ${COUNTRY_LABEL[e.country]}` : ""} · by{" "}
            {e.creator.displayName} ({e.organizer})
          </p>
          <p className="mt-3 text-sm whitespace-pre-line">{e.description}</p>
          {e.registrationUrl && (
            <p className="mt-2 text-sm">
              Registration:{" "}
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
            <ActionForm action={reviewEventAction} submit="Approve & publish" size="sm">
              <input type="hidden" name="eventId" value={e.id} />
              <input type="hidden" name="decision" value="approve" />
            </ActionForm>
            <ActionForm action={reviewEventAction} submit="Reject" variant="secondary" size="sm">
              <input type="hidden" name="eventId" value={e.id} />
              <input type="hidden" name="decision" value="reject" />
              <Field label="Reason (sent to the creator)">
                {({ id }) => <Textarea id={id} name="reason" className="min-h-16" />}
              </Field>
            </ActionForm>
          </div>
        </article>
      ))}
    </div>
  );
}
