import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { getProjectForAdmin } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { ProjectForm } from "../../../../components/admin/project-form.tsx";
import { FileUpload } from "../../../../components/admin/file-upload.tsx";
import { db } from "../../../../server/db.ts";
import { fileSize } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";

export const metadata: Metadata = { title: "Edit project" };

export default async function EditProject({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const actor = await requirePageRole(["CONTENT_ADMIN"], `/admin/projects/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { project, facets } = await getProjectForAdmin(db, actor, id);
  if (!project) notFound();
  const saved = (await searchParams).saved;
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <a href="/admin/projects" className="text-sm text-text-muted hover:text-text">
          ← Projects
        </a>
        <h1 className="mt-3 font-display text-2xl font-semibold">{project.title}</h1>
        <p className="font-mono text-xs text-text-subtle">
          {project.code} ·{" "}
          <a className="text-accent hover:underline" href={`/projects/${project.slug}`}>
            view public page
          </a>
        </p>
        {saved && (
          <p
            role="status"
            className="mt-4 rounded-lg bg-success-soft px-3 py-2 text-sm text-success"
          >
            Saved.
          </p>
        )}
        <section
          className="mt-8 rounded-2xl border border-border bg-surface p-5"
          aria-labelledby="files"
        >
          <h2 id="files" className="font-semibold">
            Files
          </h2>
          <ul className="mt-3 divide-y divide-border">
            {project.files.map((f) => (
              <li key={f.id} className="flex items-center gap-3 py-2 text-sm">
                <FileText className="size-4 text-text-muted" />
                <span className="flex-1 truncate">{f.fileName}</span>
                <span className="text-xs text-text-subtle">{fileSize(f.sizeBytes)}</span>
                <a className="text-accent hover:underline" href={`/files/${f.id}`}>
                  Download
                </a>
              </li>
            ))}
            {project.files.length === 0 && (
              <li className="py-2 text-sm text-text-muted">No files yet.</li>
            )}
          </ul>
          <div className="mt-4">
            <FileUpload projectId={project.id} />
          </div>
        </section>
        <section className="mt-8">
          <ProjectForm
            project={{ ...project, price: project.price.toFixed(0) }}
            departments={facets.departments}
            categories={facets.categories}
          />
        </section>
      </div>
    </main>
  );
}
