import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { listCommunityLinks } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { db } from "../../../server/db.ts";

export const metadata: Metadata = { title: "Contact" };
export const revalidate = 300;

/** Contact channels are the published community links (no invented addresses or numbers — D-040). */
export default async function ContactPage() {
  const links = await listCommunityLinks(db);
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow="Contact" title="Get in touch" />
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        {links.length ? (
          <ul className="space-y-3">
            {links.map((l) => (
              <li key={l.id}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-5 hover:border-border-strong"
                >
                  <MessageCircle className="size-5 text-accent" />
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-border p-8 text-center text-text-muted">
            Contact details will be published here shortly.
          </p>
        )}
      </div>
    </main>
  );
}
