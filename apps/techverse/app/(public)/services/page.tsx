import type { Metadata } from "next";
import { Wrench } from "lucide-react";
import { EmptyState } from "@techverse/ui";
import { listServices } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { db } from "../../../server/db.ts";
import { getT } from "../../../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.services.title };
}
export const revalidate = 300;

export default async function ServicesPage() {
  const [{ t }, services] = await Promise.all([getT(), listServices(db)]);
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow={t.services.title} title={t.services.heading} />
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        {services.length ? (
          <ul className="grid gap-4 sm:grid-cols-2">
            {services.map((s) => (
              <li key={s.slug} className="rounded-2xl border border-border bg-surface p-6">
                <h2 className="font-display text-lg font-semibold">{s.name}</h2>
                <p className="mt-2 text-sm text-text-muted">{s.summary}</p>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<Wrench className="size-5" />}
            title={t.services.emptyTitle}
            description={t.services.emptyBody}
            action={
              <a href="/contact" className="text-sm text-accent hover:underline">
                {t.services.contact}
              </a>
            }
          />
        )}
      </div>
    </main>
  );
}
