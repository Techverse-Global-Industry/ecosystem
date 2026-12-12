import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { ButtonLink, StatusBadge } from "@techverse/ui";
import { listProjectsForAdmin } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../components/site/header.tsx";
import { db } from "../../../server/db.ts";
import { fcfa } from "../../../server/format.ts";
import { requirePageRole } from "../../../server/guard.ts";

export const metadata: Metadata = { title: "Manage projects" };

export default async function AdminProjects() {
  const actor = await requirePageRole(["CONTENT_ADMIN"], "/admin/projects");
  const projects = await listProjectsForAdmin(db, actor);
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-display text-display-sm font-semibold">Projects</h1>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/admin/categories" variant="secondary">
              Categories
            </ButtonLink>
            <ButtonLink href="/admin/team" variant="secondary">
              Team
            </ButtonLink>
            <ButtonLink href="/admin/projects/new" icon={<Plus className="size-4" />}>
              New project
            </ButtonLink>
          </div>
        </div>
        <div className="mt-6 overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs text-text-subtle uppercase">
              <tr>
                <th className="px-4 py-3">Project</th>
                <th className="hidden px-4 py-3 sm:table-cell">Department</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="hidden px-4 py-3 text-right sm:table-cell">Files · Orders</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <a href={`/admin/projects/${p.id}`} className="font-medium hover:text-accent">
                      {p.title}
                    </a>
                    <p className="font-mono text-2xs text-text-subtle">{p.code}</p>
                  </td>
                  <td className="hidden px-4 py-3 text-text-muted sm:table-cell">
                    {p.department.name}
                  </td>
                  <td className="px-4 py-3 text-right tabular">{fcfa(p.price)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="hidden px-4 py-3 text-right text-text-muted tabular sm:table-cell">
                    {p._count.files} · {p._count.orders}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
