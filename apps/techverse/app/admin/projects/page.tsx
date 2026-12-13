import { getT } from "../../../i18n/server.ts";
import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { ButtonLink, StatusBadge } from "@techverse/ui";
import { listProjectsForAdmin } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../components/site/header.tsx";
import { db } from "../../../server/db.ts";
import { fcfa } from "../../../server/format.ts";
import { requirePageRole } from "../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.admin.manage };
}

export default async function AdminProjects() {
  const actor = await requirePageRole(["CONTENT_ADMIN"], "/admin/projects");
  const [projects, { t }] = await Promise.all([listProjectsForAdmin(db, actor), getT()]);
  const a = t.admin;
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-display text-display-sm font-semibold">{a.projects}</h1>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/admin/categories" variant="secondary">
              {a.categories}
            </ButtonLink>
            <ButtonLink href="/admin/team" variant="secondary">
              {a.team}
            </ButtonLink>
            <ButtonLink href="/admin/projects/new" icon={<Plus className="size-4" />}>
              {a.newProject}
            </ButtonLink>
          </div>
        </div>
        <div className="mt-6 overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs text-text-subtle uppercase">
              <tr>
                <th className="px-4 py-3">{a.project}</th>
                <th className="hidden px-4 py-3 sm:table-cell">{a.department}</th>
                <th className="px-4 py-3 text-right">{a.price}</th>
                <th className="px-4 py-3">{a.status}</th>
                <th className="hidden px-4 py-3 text-right sm:table-cell">{a.filesOrders}</th>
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
