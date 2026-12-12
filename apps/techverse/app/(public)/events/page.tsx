import type { Metadata } from "next";
import { CalendarX } from "lucide-react";
import { EmptyState } from "@techverse/ui";
import { listPublicEvents } from "@techverse/domain-events";
import { eventDate, shortDate } from "../../../server/format.ts";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { db } from "../../../server/db.ts";
import { getT } from "../../../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.events.title };
}
export const revalidate = 60;

export default async function EventsPage() {
  const [{ t, locale }, upcoming, past] = await Promise.all([
    getT(),
    listPublicEvents(db),
    listPublicEvents(db, { past: true, take: 6 }),
  ]);
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow={t.events.title} title={t.events.heading}>
        {t.events.lead}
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
                    {eventDate(e.startsAt, locale)}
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
            title={t.events.emptyTitle}
            description={t.events.emptyBody}
            action={
              <a href="/community" className="text-sm text-accent hover:underline">
                {t.events.join}
              </a>
            }
          />
        )}
        {past.length > 0 && (
          <section className="mt-12" aria-labelledby="past">
            <h2 id="past" className="text-sm font-semibold text-text-muted">
              {t.events.past}
            </h2>
            <ul className="mt-3 divide-y divide-border">
              {past.map((e) => (
                <li key={e.slug} className="flex justify-between gap-4 py-3 text-sm">
                  <a className="hover:text-accent" href={`/events/${e.slug}`}>
                    {e.title}
                  </a>
                  <span className="text-text-subtle">{shortDate(e.startsAt, locale)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
