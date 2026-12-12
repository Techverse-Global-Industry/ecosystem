import { getT } from "../../../../i18n/server.ts";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays, ExternalLink, MapPin, User } from "lucide-react";
import { ButtonLink } from "@techverse/ui";
import { getPublishedHousingEvent } from "@techverse/domain-events";
import { db } from "../../../../server/db.ts";
import { dateTime } from "../../../../server/format.ts";
import { SiteHeader } from "../../../../components/site/header.tsx";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getPublishedHousingEvent(db, (await params).slug);
  return { title: e?.title ?? (await getT()).t.listings.notFound };
}

export default async function EventPage({ params }: Props) {
  const [{ t, locale }, e] = await Promise.all([
    getT(),
    getPublishedHousingEvent(db, (await params).slug),
  ]);
  if (!e) notFound();
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <a href="/events" className="text-sm text-text-muted hover:text-text">
          {t.events.back}
        </a>
        <h1 className="mt-4 font-display text-display-sm font-bold tracking-tight">{e.title}</h1>
        <dl className="mt-6 grid gap-3 rounded-2xl border border-border bg-surface p-5 text-sm sm:grid-cols-3">
          <div className="flex gap-2">
            <CalendarDays className="size-4 text-accent" />
            <dd>{dateTime(e.startsAt, locale)}</dd>
          </div>
          <div className="flex gap-2">
            <MapPin className="size-4 text-accent" />
            <dd>
              {e.venue}, {e.city}
              {t.countries[e.country] ? `, ${t.countries[e.country]}` : ""}
            </dd>
          </div>
          <div className="flex gap-2">
            <User className="size-4 text-accent" />
            <dd>{e.organizer}</dd>
          </div>
        </dl>
        <p className="mt-8 leading-relaxed whitespace-pre-line">{e.description}</p>
        {e.registrationUrl && (
          <ButtonLink
            className="mt-8"
            href={e.registrationUrl}
            target="_blank"
            rel="noopener noreferrer"
            iconRight={<ExternalLink className="size-4" />}
          >
            {t.events.register}
          </ButtonLink>
        )}
      </div>
    </main>
  );
}
