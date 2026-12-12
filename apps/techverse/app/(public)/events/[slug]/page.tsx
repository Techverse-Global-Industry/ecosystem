import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays, ExternalLink, MapPin, User } from "lucide-react";
import { ButtonLink } from "@techverse/ui";
import { getPublicEvent } from "@techverse/domain-events";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { PageHeader } from "../../../../components/site/page-header.tsx";
import { db } from "../../../../server/db.ts";
import { eventDate } from "../../../../server/format.ts";
import { getT } from "../../../../i18n/server.ts";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getPublicEvent(db, (await params).slug);
  return { title: e?.title ?? (await getT()).t.projects.notFound };
}

export default async function EventPage({ params }: Props) {
  const [{ t, locale }, e] = await Promise.all([getT(), getPublicEvent(db, (await params).slug)]);
  if (!e) notFound();
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow={t.events.event} title={e.title} />
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <dl className="grid gap-3 rounded-2xl border border-border bg-surface p-5 text-sm sm:grid-cols-3">
          <div className="flex gap-2">
            <CalendarDays className="size-4 text-accent" />
            <div>
              <dt className="sr-only">{t.events.when}</dt>
              <dd>{eventDate(e.startsAt, locale)}</dd>
            </div>
          </div>
          <div className="flex gap-2">
            <MapPin className="size-4 text-accent" />
            <div>
              <dt className="sr-only">{t.events.where}</dt>
              <dd>{e.location}</dd>
            </div>
          </div>
          <div className="flex gap-2">
            <User className="size-4 text-accent" />
            <div>
              <dt className="sr-only">{t.events.organiser}</dt>
              <dd>{e.organizer}</dd>
            </div>
          </div>
        </dl>
        <p className="mt-8 leading-relaxed whitespace-pre-line">{e.description}</p>
        {e.registrationUrl && (
          <ButtonLink
            className="mt-8"
            href={e.registrationUrl}
            rel="noopener noreferrer"
            target="_blank"
            iconRight={<ExternalLink className="size-4" />}
          >
            {t.events.register}
          </ButtonLink>
        )}
        <a href="/events" className="mt-10 block text-sm text-accent hover:underline">
          {t.events.all}
        </a>
      </div>
    </main>
  );
}
