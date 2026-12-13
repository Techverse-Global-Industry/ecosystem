import { getT } from "../../../../i18n/server.ts";
import type { Metadata } from "next";
import { catalogFacets } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { ProjectForm } from "../../../../components/admin/project-form.tsx";
import { db } from "../../../../server/db.ts";
import { requirePageRole } from "../../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.admin.newProject };
}

export default async function NewProject() {
  await requirePageRole(["CONTENT_ADMIN"], "/admin/projects/new");
  const [f, { t }] = await Promise.all([catalogFacets(db), getT()]);
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <a href="/admin/projects" className="text-sm text-text-muted hover:text-text">
          {t.admin.back}
        </a>
        <h1 className="mt-3 font-display text-2xl font-semibold">{t.admin.newProject}</h1>
        <div className="mt-6">
          <ProjectForm project={null} departments={f.departments} categories={f.categories} />
        </div>
      </div>
    </main>
  );
}
