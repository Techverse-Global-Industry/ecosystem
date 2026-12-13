import { fmt } from "@techverse/ui";
import { getT } from "../../../i18n/server.ts";
import type { Metadata } from "next";
import { listTaxonomy } from "@techverse/domain-catalog";
import { TaxonomyForm } from "../../../components/admin/taxonomy-form.tsx";
import { SiteHeader } from "../../../components/site/header.tsx";
import { saveCategoryAction, saveDepartmentAction } from "../../../server/actions/admin.ts";
import { db } from "../../../server/db.ts";
import { requirePageRole } from "../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.admin.taxonomyTitle };
}

/** The lists projects are filed under and filtered by (spec §5). Renames keep projects attached. */
export default async function CategoriesPage() {
  const actor = await requirePageRole(["CONTENT_ADMIN"], "/admin/categories");
  const [{ departments, categories }, { t }] = await Promise.all([listTaxonomy(db, actor), getT()]);
  const a = t.admin;
  const count = (n: number) => (n === 1 ? a.oneProject : fmt(a.nProjects, { n }));
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <a href="/admin/projects" className="text-sm text-text-muted hover:text-text">
          {a.back}
        </a>
        <h1 className="mt-3 font-display text-display-sm font-semibold">{a.taxonomyTitle}</h1>
        <p className="mt-1 max-w-2xl text-text-muted">{a.taxonomyLead}</p>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {(
            [
              ["departments", departments, saveDepartmentAction, true],
              ["categories", categories, saveCategoryAction, false],
            ] as const
          ).map(([title, rows, action, withFaculty]) => (
            <section key={title} className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="font-display text-lg font-semibold">
                {fmt(title === "departments" ? a.departmentsN : a.categoriesN, { n: rows.length })}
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
                      submit={a.rename}
                    />
                    <p className="mt-1 text-xs text-text-subtle">{count(r._count.projects)}</p>
                  </li>
                ))}
              </ul>
              <h3 className="mt-4 mb-2 text-sm font-semibold">
                {title === "departments" ? a.addDepartment : a.addCategory}
              </h3>
              <TaxonomyForm action={action} withFaculty={withFaculty} submit={a.add} />
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
