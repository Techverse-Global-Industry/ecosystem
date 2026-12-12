import type { Metadata } from "next";
import { GraduationCap } from "lucide-react";
import { ButtonLink, EmptyState } from "@techverse/ui";
import { listCourses } from "@techverse/domain-catalog";
import { fcfa } from "../../../server/format.ts";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { db } from "../../../server/db.ts";
import { getT } from "../../../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.training.title };
}
export const revalidate = 300;

export default async function TrainingPage() {
  const [{ t }, courses] = await Promise.all([getT(), listCourses(db)]);
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow={t.training.eyebrow} title={t.training.title} />
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        {courses.length ? (
          <ul className="grid gap-4 sm:grid-cols-2">
            {courses.map((c) => (
              <li
                key={c.slug}
                className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-6"
              >
                <h2 className="font-display text-lg font-semibold">{c.title}</h2>
                <p className="text-sm text-text-muted">{c.summary}</p>
                <p className="text-xs text-text-subtle">
                  {[c.format, c.duration, c.price ? fcfa(c.price) : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {c.enrolUrl && (
                  <ButtonLink
                    href={c.enrolUrl}
                    size="sm"
                    variant="secondary"
                    className="self-start"
                    rel="noopener noreferrer"
                  >
                    {t.training.enrol}
                  </ButtonLink>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<GraduationCap className="size-5" />}
            title={t.training.emptyTitle}
            description={t.training.emptyBody}
            action={
              <a href="/community" className="text-sm text-accent hover:underline">
                {t.training.join}
              </a>
            }
          />
        )}
      </div>
    </main>
  );
}
