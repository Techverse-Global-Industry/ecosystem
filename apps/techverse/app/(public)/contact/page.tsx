import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { listCommunityLinks } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { getT } from "../../../i18n/server.ts";
import { ORG } from "../../../lib/org.ts";
import { db } from "../../../server/db.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.contact.title };
}

const card =
  "flex min-h-11 items-start gap-4 rounded-2xl border border-border bg-surface p-5 hover:border-border-strong";

/** Contact details from the owner (2026-12-12) plus the published community links (D-040). */
export default async function ContactPage() {
  const [{ t }, links] = await Promise.all([getT(), listCommunityLinks(db)]);
  const c = t.contact;
  const whatsapp = links.find((l) => l.platform === "whatsapp");
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow={c.title} title={c.heading}>
        {c.lead}
      </PageHeader>
      <div className="mx-auto grid max-w-4xl gap-3 px-5 py-10 sm:grid-cols-2 sm:px-8">
        <a href={`tel:${ORG.phone.tel}`} className={card}>
          <Phone className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden="true" />
          <span>
            <span className="block text-sm text-text-muted">{c.phone}</span>
            <span className="font-medium">{ORG.phone.display}</span>
          </span>
        </a>
        <a href={`mailto:${ORG.email}`} className={card}>
          <Mail className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-sm text-text-muted">{c.email}</span>
            <span className="font-medium break-all">{ORG.email}</span>
          </span>
        </a>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ORG.mapsQuery)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={card}
        >
          <MapPin className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden="true" />
          <span>
            <span className="block text-sm text-text-muted">{c.office}</span>
            <span className="font-medium">{ORG.address}</span>
          </span>
        </a>
        <div className={card}>
          <Clock className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden="true" />
          <span>
            <span className="block text-sm text-text-muted">{c.hours}</span>
            <span className="font-medium">{c.hoursValue}</span>
          </span>
        </div>
        {whatsapp && (
          <a
            href={whatsapp.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${card} sm:col-span-2`}
          >
            <MessageCircle className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden="true" />
            <span>
              <span className="block text-sm text-text-muted">{c.community}</span>
              <span className="font-medium">{c.joinWhatsapp}</span>
            </span>
          </a>
        )}
      </div>
    </main>
  );
}
