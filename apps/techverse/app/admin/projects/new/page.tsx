import type { Metadata } from "next";
import { catalogFacets } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { ProjectForm } from "../../../../components/admin/project-form.tsx";
import { db } from "../../../../server/db.ts";
import { requirePageRole } from "../../../../server/guard.ts";

export const metadata: Metadata = { title: "New project" };

export default async function NewProject() {
  await requirePageRole(["CONTENT_ADMIN"], "/admin/projects/new");
  const f = await catalogFacets(db);
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <a href="/admin/projects" className="text-sm text-text-muted hover:text-text">
          ← Projects
        </a>
        <h1 className="mt-3 font-display text-2xl font-semibold">New project</h1>
        <div className="mt-6">
          <ProjectForm project={null} departments={f.departments} categories={f.categories} />
        </div>
      </div>
    </main>
  );
}
