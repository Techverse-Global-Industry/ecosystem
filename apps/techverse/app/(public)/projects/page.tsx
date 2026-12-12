import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { EmptyState, cn, fmt } from "@techverse/ui";
import { searchCatalog } from "@techverse/domain-catalog";
import { currentActor } from "../../../server/auth.ts";
import { db } from "../../../server/db.ts";
import { getT } from "../../../i18n/server.ts";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { CatalogFilters } from "../../../components/catalog/filters.tsx";
import { ProjectCard } from "../../../components/catalog/project-card.tsx";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.projects.title, description: t.projects.description };
}

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [actor, sp, { t }] = await Promise.all([currentActor(), searchParams, getT()]);
  const m = t.projects;
  const r = await searchCatalog(db, actor, sp);
  const pageHref = (page: number) => {
    const q = new URLSearchParams(
      Object.entries(r.params)
        .filter(
          ([, v]) =>
            v !== undefined &&
            v !== "" &&
            !(typeof v === "string" && ["available", "newest"].includes(v)),
        )
        .map(([k, v]) => [k, String(v)]),
    );
    q.set("page", String(page));
    return `/projects?${q}`;
  };
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow={m.eyebrow} title={m.heading}>
        {m.lead}
      </PageHeader>
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <CatalogFilters
          params={r.params}
          departments={r.facets.departments}
          categories={r.facets.categories}
        />
        <p className="mt-6 text-sm text-text-muted" aria-live="polite">
          {r.total === 1 ? m.oneResult : fmt(m.results, { n: r.total })}
          {r.params.q && fmt(m.forQuery, { q: r.params.q })}
        </p>
        {r.items.length ? (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {r.items.map((p) => (
              <li key={p.id}>
                <ProjectCard p={p} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            className="mt-4"
            icon={<SearchX className="size-5" />}
            title={m.noMatchTitle}
            description={m.noMatchBody}
            action={
              <a href="/projects" className="text-sm text-accent hover:underline">
                {m.clear}
              </a>
            }
          />
        )}
        {r.pages > 1 && (
          <nav aria-label={m.pages} className="mt-8 flex items-center justify-center gap-2">
            <a
              aria-disabled={r.page <= 1}
              href={r.page > 1 ? pageHref(r.page - 1) : undefined}
              className={cn(
                "inline-flex h-11 items-center gap-1 rounded-lg border border-border px-4 text-sm",
                r.page <= 1 && "pointer-events-none opacity-40",
              )}
            >
              <ChevronLeft className="size-4" /> {m.previous}
            </a>
            <span className="px-3 text-sm text-text-muted tabular">
              {fmt(m.pageOf, { page: r.page, pages: r.pages })}
            </span>
            <a
              aria-disabled={r.page >= r.pages}
              href={r.page < r.pages ? pageHref(r.page + 1) : undefined}
              className={cn(
                "inline-flex h-11 items-center gap-1 rounded-lg border border-border px-4 text-sm",
                r.page >= r.pages && "pointer-events-none opacity-40",
              )}
            >
              {m.next} <ChevronRight className="size-4" />
            </a>
          </nav>
        )}
      </div>
    </main>
  );
}
