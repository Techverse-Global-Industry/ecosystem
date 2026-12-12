import { getT } from "../../../i18n/server.ts";
import type { Metadata } from "next";
import { CalendarX } from "lucide-react";
import { EmptyState } from "@techverse/ui";
import { listPublishedHousingEvents } from "@techverse/domain-events";
import { db } from "../../../server/db.ts";
import { dateTime } from "../../../server/format.ts";
import { SiteHeader } from "../../../components/site/header.tsx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.events.title };
}
export const revalidate = 60;

export default async function EventsPage() {
  const [{ t, locale }, events] = await Promise.all([getT(), listPublishedHousingEvents(db)]);
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
        <h1 className="font-display text-display-sm font-bold tracking-tight">{t.events.title}</h1>
        <p className="mt-2 text-text-muted">{t.events.lead}</p>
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
                    {dateTime(e.startsAt, locale)}
                  </time>
                  <span>
                    <span className="block font-display text-lg font-bold">{e.title}</span>
                    <span className="text-sm text-text-muted">
                      {e.venue}, {e.city}
                      {t.countries[e.country] ? `, ${t.countries[e.country]}` : ""}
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
            title={t.events.emptyTitle}
            description={t.events.emptyBody}
          />
        )}
      </div>
    </main>
  );
}
