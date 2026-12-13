import { getT } from "../../../../i18n/server.ts";
import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { ButtonLink, StatusBadge, VerificationBadge, fmt } from "@techverse/ui";
import { listListingsForAdmin } from "@techverse/domain-property";
import { db } from "../../../../server/db.ts";
import { ago, fcfa } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.admin.listings };
}

export default async function AdminListings() {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin/listings");
  const [rows, { t, locale }] = await Promise.all([listListingsForAdmin(db, actor), getT()]);
  const a = t.admin;
  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">{a.listings}</h1>
        <ButtonLink href="/admin/listings/new" icon={<Plus className="size-4" />}>
          {a.newListing}
        </ButtonLink>
      </div>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-text-subtle uppercase">
            <tr>
              <th className="px-4 py-3">{a.listing}</th>
              <th className="px-4 py-3">{a.source}</th>
              <th className="hidden px-4 py-3 md:table-cell">{a.availability}</th>
              <th className="hidden px-4 py-3 md:table-cell">{a.lastCheckedCol}</th>
              <th className="px-4 py-3">{a.status}</th>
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
                    {p._count.units ? ` · ${fmt(a.nRooms, { n: p._count.units })}` : ""}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <VerificationBadge verified={p.verification === "VERIFIED"} locale={locale} />
                  {p.agentLinks[0] && (
                    <p className="mt-1 text-xs text-text-muted">{p.agentLinks[0].agent.name}</p>
                  )}
                </td>
                <td className="hidden px-4 py-3 md:table-cell">
                  <StatusBadge status={p.availability} />
                </td>
                <td className="hidden px-4 py-3 text-text-muted md:table-cell">
                  {ago(p.lastCheckedAt, a)}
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
