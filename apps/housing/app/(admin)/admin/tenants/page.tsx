import type { Metadata } from "next";
import { StatusBadge } from "@techverse/ui";
import { listTenanciesForAdmin } from "@techverse/domain-tenancy";
import { db } from "../../../../server/db.ts";
import { fcfa, shortDate } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";

export const metadata: Metadata = { title: "Tenants" };

export default async function Tenants() {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin/tenants");
  const rows = await listTenanciesForAdmin(db, actor);
  const today = new Date(new Date().toDateString());
  return (
    <div className="max-w-6xl">
      <h1 className="font-display text-2xl font-bold">Tenants</h1>
      <p className="text-sm text-text-muted">
        Rent payments are verified in TG Management; receipts are issued here automatically.
      </p>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-text-subtle uppercase">
            <tr>
              <th className="px-4 py-3">Tenant</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3 text-right">Rent</th>
              <th className="px-4 py-3">Next due</th>
              <th className="hidden px-4 py-3 md:table-cell">Last payment</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const overdue = t.status === "ACTIVE" && t.nextDueDate && t.nextDueDate < today;
              return (
                <tr key={t.id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">
                    {t.tenant.fullName}
                    <p className="text-xs text-text-muted">{t.tenant.phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    {t.unit.property.title} · {t.unit.name}
                    <p className="font-mono text-xs text-text-subtle">{t.reference}</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular">{fcfa(t.rentAmount)}</td>
                  <td className={`px-4 py-3 ${overdue ? "font-semibold text-danger" : ""}`}>
                    {t.nextDueDate ? shortDate(t.nextDueDate) : "—"}
                    {overdue && " · overdue"}
                  </td>
                  <td className="hidden px-4 py-3 md:table-cell">
                    {t.payments[0] ? (
                      <StatusBadge status={t.payments[0].status} />
                    ) : (
                      <span className="text-text-muted">none</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={t.status} />
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-text-muted">
                  No tenancies yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
