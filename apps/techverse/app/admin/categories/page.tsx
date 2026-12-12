import type { Metadata } from "next";
import { listTaxonomy } from "@techverse/domain-catalog";
import { TaxonomyForm } from "../../../components/admin/taxonomy-form.tsx";
import { SiteHeader } from "../../../components/site/header.tsx";
import { saveCategoryAction, saveDepartmentAction } from "../../../server/actions/admin.ts";
import { db } from "../../../server/db.ts";
import { requirePageRole } from "../../../server/guard.ts";

export const metadata: Metadata = { title: "Departments & categories" };

/** The lists projects are filed under and filtered by (spec §5). Renames keep projects attached. */
export default async function CategoriesPage() {
  const actor = await requirePageRole(["CONTENT_ADMIN"], "/admin/categories");
  const { departments, categories } = await listTaxonomy(db, actor);
  const count = (n: number) => (n === 1 ? "1 project" : `${n} projects`);
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <a href="/admin/projects" className="text-sm text-text-muted hover:text-text">
          ← Projects
        </a>
        <h1 className="mt-3 font-display text-display-sm font-semibold">
          Departments &amp; categories
        </h1>
        <p className="mt-1 max-w-2xl text-text-muted">
          Every project belongs to one department and one category, and visitors filter by both.
          Renaming one updates every project in it.
        </p>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {(
            [
              ["Departments", departments, saveDepartmentAction, true],
              ["Categories", categories, saveCategoryAction, false],
            ] as const
          ).map(([title, rows, action, withFaculty]) => (
            <section key={title} className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="font-display text-lg font-semibold">
                {title} · {rows.length}
              </h2>
              <ul className="mt-3 divide-y divide-border">
                {rows.map((r) => (
                  <li key={r.id} className="py-3">
                    <TaxonomyForm
                      action={action}
                      id={r.id}
                      name={r.name}
                      faculty={"faculty" in r ? r.faculty : null}
                      withFaculty={withFaculty}
                      submit="Rename"
                    />
                    <p className="mt-1 text-xs text-text-subtle">{count(r._count.projects)}</p>
                  </li>
                ))}
              </ul>
              <h3 className="mt-4 mb-2 text-sm font-semibold">
                Add {title === "Departments" ? "a department" : "a category"}
              </h3>
              <TaxonomyForm action={action} withFaculty={withFaculty} submit="Add" />
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
