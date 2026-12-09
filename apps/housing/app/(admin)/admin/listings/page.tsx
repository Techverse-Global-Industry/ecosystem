import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { ButtonLink, StatusBadge, VerificationBadge } from "@techverse/ui";
import { listListingsForAdmin } from "@techverse/domain-property";
import { db } from "../../../../server/db.ts";
import { ago, fcfa } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";

export const metadata: Metadata = { title: "Listings" };

export default async function AdminListings() {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin/listings");
  const rows = await listListingsForAdmin(db, actor);
  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">Listings & rooms</h1>
        <ButtonLink href="/admin/listings/new" icon={<Plus className="size-4" />}>
          New listing
        </ButtonLink>
      </div>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-text-subtle uppercase">
            <tr>
              <th className="px-4 py-3">Listing</th>
              <th className="px-4 py-3">Source</th>
              <th className="hidden px-4 py-3 md:table-cell">Availability</th>
              <th className="hidden px-4 py-3 md:table-cell">Last checked</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-border">
                <td className="px-4 py-3">
                  <a href={`/admin/listings/${p.id}`} className="font-medium hover:text-accent">
                    {p.title}
                  </a>
                  <p className="text-xs text-text-muted">
                    {p.code} · {p.area}, {p.city} · {fcfa(p.price)}
                    {p._count.units ? ` · ${p._count.units} rooms` : ""}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <VerificationBadge verified={p.verification === "VERIFIED"} />
                  {p.agentLinks[0] && (
                    <p className="mt-1 text-xs text-text-muted">{p.agentLinks[0].agent.name}</p>
                  )}
                </td>
                <td className="hidden px-4 py-3 md:table-cell">
                  <StatusBadge status={p.availability} />
                </td>
                <td className="hidden px-4 py-3 text-text-muted md:table-cell">
                  {ago(p.lastCheckedAt)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={p.listingStatus} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
