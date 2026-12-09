import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { EmptyState, cn } from "@techverse/ui";
import { searchCatalog } from "@techverse/domain-catalog";
import { currentActor } from "../../../server/auth.ts";
import { db } from "../../../server/db.ts";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { CatalogFilters } from "../../../components/catalog/filters.tsx";
import { ProjectCard } from "../../../components/catalog/project-card.tsx";

export const metadata: Metadata = {
  title: "Projects & resources",
  description:
    "Search project templates, source-code demonstrations, datasets and guides by department, level and price.",
};

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [actor, sp] = await Promise.all([currentActor(), searchParams]);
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
      <PageHeader eyebrow="Projects marketplace" title="Projects & learning resources">
        Templates, source-code demonstrations, datasets and documentation guides for study and
        reference. Not for submitting as your own work.
      </PageHeader>
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <CatalogFilters
          params={r.params}
          departments={r.facets.departments}
          categories={r.facets.categories}
        />
        <p className="mt-6 text-sm text-text-muted" aria-live="polite">
          {r.total === 1 ? "1 resource" : `${r.total} resources`}
          {r.params.q && <> for “{r.params.q}”</>}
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
            title="No resources match"
            description="Try fewer words or clear some filters."
            action={
              <a href="/projects" className="text-sm text-accent hover:underline">
                Clear search
              </a>
            }
          />
        )}
        {r.pages > 1 && (
          <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-2">
            <a
              aria-disabled={r.page <= 1}
              href={r.page > 1 ? pageHref(r.page - 1) : undefined}
              className={cn(
                "inline-flex h-11 items-center gap-1 rounded-lg border border-border px-4 text-sm",
                r.page <= 1 && "pointer-events-none opacity-40",
              )}
            >
              <ChevronLeft className="size-4" /> Previous
            </a>
            <span className="px-3 text-sm text-text-muted tabular">
              Page {r.page} of {r.pages}
            </span>
            <a
              aria-disabled={r.page >= r.pages}
              href={r.page < r.pages ? pageHref(r.page + 1) : undefined}
              className={cn(
                "inline-flex h-11 items-center gap-1 rounded-lg border border-border px-4 text-sm",
                r.page >= r.pages && "pointer-events-none opacity-40",
              )}
            >
              Next <ChevronRight className="size-4" />
            </a>
          </nav>
        )}
      </div>
    </main>
  );
}
