import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { ButtonLink } from "@techverse/ui";
import { listCommunityLinks } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { db } from "../../../server/db.ts";
import { getT } from "../../../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.community.title };
}
export const revalidate = 300;

/** The website doesn't replace WhatsApp; it points to it (spec §4). */
export default async function CommunityPage() {
  const [{ t }, links] = await Promise.all([getT(), listCommunityLinks(db)]);
  const c = t.community;
  const primary = links.find((l) => l.isPrimary) ?? links[0];
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow={c.title} title={c.heading}>
        {c.lead}
      </PageHeader>
      <div className="mx-auto max-w-3xl space-y-6 px-5 py-10 sm:px-8">
        {primary ? (
          <div className="rounded-3xl border border-border bg-[radial-gradient(120%_120%_at_0%_0%,rgb(95_211_154/0.16),transparent_60%)] p-8">
            <h2 className="font-display text-2xl font-semibold">
              {primary.platform === "whatsapp" ? c.linkLabel : primary.label}
            </h2>
            {primary.description && <p className="mt-2 text-text-muted">{primary.description}</p>}
            <ButtonLink
              className="mt-6"
              size="lg"
              href={primary.url}
              target="_blank"
              rel="noopener noreferrer"
              icon={<MessageCircle className="size-4" />}
            >
              {c.joinWhatsapp}
            </ButtonLink>
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-border p-8 text-center text-text-muted">
            {c.soon}
          </p>
        )}
        {links
          .filter((l) => l !== primary)
          .map((l) => (
            <a
              key={l.id}
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-2xl border border-border bg-surface p-5 hover:border-border-strong"
            >
              {l.label}
            </a>
          ))}
        <p className="text-sm text-text-muted">
          {c.alsoSee}{" "}
          <a className="text-accent hover:underline" href="/events">
            {c.events}
          </a>{" "}
          {c.and}{" "}
          <a className="text-accent hover:underline" href="/projects">
            {c.resources}
          </a>
          .
        </p>
      </div>
    </main>
  );
}
