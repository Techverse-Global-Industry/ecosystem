import type { Metadata } from "next";
import { CalendarX } from "lucide-react";
import { EmptyState } from "@techverse/ui";
import { COUNTRY_LABEL, listPublishedHousingEvents } from "@techverse/domain-events";
import { db } from "../../../server/db.ts";
import { dateTime } from "../../../server/format.ts";
import { SiteHeader } from "../../../components/site/header.tsx";

export const metadata: Metadata = { title: "Events" };
export const revalidate = 60;

export default async function EventsPage() {
  const events = await listPublishedHousingEvents(db);
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
        <h1 className="font-display text-display-sm font-bold tracking-tight">Events</h1>
        <p className="mt-2 text-text-muted">
          Approved events in Benin, Nigeria and nearby. Every event is reviewed before it appears
          here.
        </p>
        {events.length ? (
          <ol className="mt-8 space-y-3">
            {events.map((e) => (
              <li key={e.id}>
                <a
                  href={`/events/${e.slug}`}
                  className="flex flex-col gap-1 rounded-2xl border border-border bg-surface p-5 hover:border-border-strong sm:flex-row sm:items-center sm:gap-6"
                >
                  <time
                    className="w-56 shrink-0 text-sm font-semibold text-[var(--tg-laterite)]"
                    dateTime={e.startsAt.toISOString()}
                  >
                    {dateTime(e.startsAt)}
                  </time>
                  <span>
                    <span className="block font-display text-lg font-bold">{e.title}</span>
                    <span className="text-sm text-text-muted">
                      {e.venue}, {e.city}
                      {COUNTRY_LABEL[e.country] ? `, ${COUNTRY_LABEL[e.country]}` : ""}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState
            className="mt-8"
            icon={<CalendarX className="size-5" />}
            title="No upcoming events"
            description="Check back soon."
          />
        )}
      </div>
    </main>
  );
}
