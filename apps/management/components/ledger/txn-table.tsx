import Link from "next/link";
import { StatusBadge, cn } from "@techverse/ui";
import { day, fcfa, SOURCE } from "../../server/format.ts";

type Row = {
  id: string;
  reference: string;
  occurredAt: Date;
  direction: "INCOME" | "EXPENSE";
  amount: { toFixed(n: number): string };
  status: string;
  sourceSystem: keyof typeof SOURCE;
  adjustsId: string | null;
  businessEntity: { name: string };
  category: { name: string };
  customerRef: { displayName: string } | null;
  propertyRef: { label: string } | null;
};

/** Server-rendered ledger table: every row is a link to the record. */
export function TxnTable({ rows, caption }: { rows: Row[]; caption: string }) {
  return (
    <div className="relative overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-border text-left text-2xs uppercase tracking-wide text-text-subtle">
          <tr>
            <th scope="col" className="px-3 py-2.5 font-medium">
              Reference
            </th>
            <th scope="col" className="px-3 py-2.5 font-medium">
              Party / category
            </th>
            <th scope="col" className="hidden px-3 py-2.5 font-medium md:table-cell">
              Business
            </th>
            <th scope="col" className="hidden px-3 py-2.5 font-medium sm:table-cell">
              Date
            </th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">
              Amount
            </th>
            <th scope="col" className="px-3 py-2.5 font-medium">
              Status
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr key={r.id} className="group relative hover:bg-surface-2/50">
              <td className="px-3 py-2.5 font-mono text-xs whitespace-nowrap text-text-muted">
                <Link
                  href={`/ledger/${r.id}`}
                  className="after:absolute after:inset-0 focus-visible:outline-none group-focus-within:text-accent"
                >
                  {r.reference.replace(/^TGM-TXN-/, "")}
                </Link>
                {r.adjustsId && (
                  <span className="ml-1 rounded bg-accent-soft px-1 text-2xs text-accent">fix</span>
                )}
              </td>
              <td className="max-w-56 px-3 py-2.5">
                <span className="block truncate">
                  {r.customerRef?.displayName ?? r.propertyRef?.label ?? r.category.name}
                </span>
                <span className="block truncate text-xs text-text-subtle">
                  {r.category.name} · {SOURCE[r.sourceSystem]}
                </span>
              </td>
              <td className="hidden px-3 py-2.5 text-text-muted md:table-cell">
                {r.businessEntity.name}
              </td>
              <td className="hidden px-3 py-2.5 whitespace-nowrap text-text-muted sm:table-cell">
                {day(r.occurredAt)}
              </td>
              <td
                className={cn(
                  "tabular px-3 py-2.5 text-right whitespace-nowrap",
                  r.direction === "EXPENSE" && "text-text-muted",
                  ["REJECTED", "CANCELLED", "ADJUSTED"].includes(r.status) &&
                    "line-through opacity-60",
                )}
              >
                {r.direction === "EXPENSE" ? "−" : "+"}
                {fcfa(r.amount)}
              </td>
              <td className="px-3 py-2.5">
                <StatusBadge status={r.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
