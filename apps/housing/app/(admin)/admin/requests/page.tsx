import type { Metadata } from "next";
import { StatusBadge } from "@techverse/ui";
import { listRequestsForAdmin } from "@techverse/domain-property";
import { db } from "../../../../server/db.ts";
import { shortDate } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";

export const metadata: Metadata = { title: "Requests" };

export default async function Requests({
  searchParams,
}: {
  searchParams: Promise<{ all?: string }>;
}) {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin/requests");
  const all = (await searchParams).all;
  const rows = all
    ? await db.propertyRequest.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { _count: { select: { items: true } }, items: { select: { outcome: true } } },
      })
    : await listRequestsForAdmin(db, actor, "OPEN");
  return (
    <div className="max-w-5xl">
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">Requests</h1>
        <a
          href={all ? "/admin/requests" : "/admin/requests?all=1"}
          className="text-sm text-accent hover:underline"
        >
          {all ? "Open only" : "Include closed"}
        </a>
      </div>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-text-subtle uppercase">
            <tr>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Customer</th>
              <th className="hidden px-4 py-3 sm:table-cell">Properties</th>
              <th className="hidden px-4 py-3 sm:table-cell">Received</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="px-4 py-3">
                  <a
                    href={`/admin/requests/${r.id}`}
                    className="font-mono text-xs font-semibold text-accent hover:underline"
                  >
                    {r.reference}
                  </a>
                </td>
                <td className="px-4 py-3">
                  {r.contactName}
                  <p className="text-xs text-text-muted">
                    {r.contactPhone} · {r.preferredContact.toLowerCase()}
                  </p>
                </td>
                <td className="hidden px-4 py-3 sm:table-cell">
                  {r._count.items} · {r.items.filter((i) => i.outcome !== "PENDING").length} checked
                </td>
                <td className="hidden px-4 py-3 text-text-muted sm:table-cell">
                  {shortDate(r.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={r.status} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-text-muted">
                  No open requests.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
