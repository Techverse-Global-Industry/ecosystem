import type { Metadata } from "next";
import { CalendarX } from "lucide-react";
import { EmptyState } from "@techverse/ui";
import { listPublicEvents } from "@techverse/domain-events";
import { eventDate } from "../../../server/format.ts";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { db } from "../../../server/db.ts";

export const metadata: Metadata = { title: "Events" };
export const revalidate = 60;

export default async function EventsPage() {
  const [upcoming, past] = await Promise.all([
    listPublicEvents(db),
    listPublicEvents(db, { past: true, take: 6 }),
  ]);
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow="Events" title="Events, workshops and meetups">
        TechVerse events and approved community and partner events. Submissions are reviewed before
        they appear here.
      </PageHeader>
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        {upcoming.length ? (
          <ol className="space-y-3">
            {upcoming.map((e) => (
              <li key={e.slug}>
                <a
                  href={`/events/${e.slug}`}
                  className="flex flex-col gap-1 rounded-2xl border border-border bg-surface p-5 hover:border-border-strong sm:flex-row sm:items-center sm:gap-6"
                >
                  <time
                    dateTime={e.startsAt.toISOString()}
                    className="w-56 shrink-0 text-sm font-medium text-accent"
                  >
                    {eventDate(e.startsAt)}
                  </time>
                  <span className="flex-1">
                    <span className="block font-display text-lg font-semibold">{e.title}</span>
                    <span className="text-sm text-text-muted">
                      {e.organizer} · {e.location}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState
            icon={<CalendarX className="size-5" />}
            title="No upcoming events"
            description="New events are announced here and in the community."
            action={
              <a href="/community" className="text-sm text-accent hover:underline">
                Join the community
              </a>
            }
          />
        )}
        {past.length > 0 && (
          <section className="mt-12" aria-labelledby="past">
            <h2 id="past" className="text-sm font-semibold text-text-muted">
              Past events
            </h2>
            <ul className="mt-3 divide-y divide-border">
              {past.map((e) => (
                <li key={e.slug} className="flex justify-between gap-4 py-3 text-sm">
                  <a className="hover:text-accent" href={`/events/${e.slug}`}>
                    {e.title}
                  </a>
                  <span className="text-text-subtle">{e.startsAt.toLocaleDateString("en-GB")}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
