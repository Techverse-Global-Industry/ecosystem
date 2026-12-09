import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { ButtonLink } from "@techverse/ui";
import { listCommunityLinks } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { db } from "../../../server/db.ts";

export const metadata: Metadata = { title: "Community" };
export const revalidate = 300;

/** The website doesn't replace WhatsApp; it points to it (spec §4). */
export default async function CommunityPage() {
  const links = await listCommunityLinks(db);
  const primary = links.find((l) => l.isPrimary) ?? links[0];
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow="Community" title="The TechVerse community">
        Conversation happens in the TechVerse WhatsApp community. This page is the official way in,
        with announcements, events and resources.
      </PageHeader>
      <div className="mx-auto max-w-3xl space-y-6 px-5 py-10 sm:px-8">
        {primary ? (
          <div className="rounded-3xl border border-border bg-[radial-gradient(120%_120%_at_0%_0%,rgb(95_211_154/0.16),transparent_60%)] p-8">
            <h2 className="font-display text-2xl font-semibold">{primary.label}</h2>
            {primary.description && <p className="mt-2 text-text-muted">{primary.description}</p>}
            <ButtonLink
              className="mt-6"
              size="lg"
              href={primary.url}
              target="_blank"
              rel="noopener noreferrer"
              icon={<MessageCircle className="size-4" />}
            >
              Join on WhatsApp
            </ButtonLink>
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-border p-8 text-center text-text-muted">
            The community link will be published here shortly.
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
          Also see{" "}
          <a className="text-accent hover:underline" href="/events">
            events
          </a>{" "}
          and{" "}
          <a className="text-accent hover:underline" href="/projects">
            project resources
          </a>
          .
        </p>
      </div>
    </main>
  );
}
