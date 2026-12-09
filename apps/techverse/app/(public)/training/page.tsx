import type { Metadata } from "next";
import { GraduationCap } from "lucide-react";
import { ButtonLink, EmptyState } from "@techverse/ui";
import { listCourses } from "@techverse/domain-catalog";
import { fcfa } from "../../../server/format.ts";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { db } from "../../../server/db.ts";

export const metadata: Metadata = { title: "Courses & training" };
export const revalidate = 300;

export default async function TrainingPage() {
  const courses = await listCourses(db);
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow="Training" title="Courses & training" />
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
                    Enrol
                  </ButtonLink>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<GraduationCap className="size-5" />}
            title="No courses open right now"
            description="New training programmes are announced in the TechVerse community."
            action={
              <a href="/community" className="text-sm text-accent hover:underline">
                Join the community
              </a>
            }
          />
        )}
      </div>
    </main>
  );
}
