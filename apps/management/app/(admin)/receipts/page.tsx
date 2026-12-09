import type { Metadata } from "next";
import Link from "next/link";
import { Receipt } from "lucide-react";
import { EmptyState } from "@techverse/ui";
import { listReceipts } from "@techverse/domain-ledger";
import { PageHeader } from "../../../components/shell/page-header.tsx";
import { db } from "../../../server/db.ts";
import { day, fcfa, SOURCE } from "../../../server/format.ts";
import { requirePageRole } from "../../../server/guard.ts";

export const metadata: Metadata = { title: "Receipts" };

/** Spec §23: every receipt links to the transaction it came from. */
export default async function ReceiptsPage() {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/receipts");
  const receipts = await listReceipts(db, actor);
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Receipts"
        description="TG Housing and TechVerse issue receipts for their payments; TG Management issues TGM receipts for income recorded here. Each is linked to its transaction."
      />
      {receipts.length === 0 ? (
        <EmptyState
          icon={<Receipt className="size-5" />}
          title="No receipts yet"
          description="A receipt is issued automatically when income is verified."
        />
      ) : (
        <div className="relative overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-sm">
            <caption className="sr-only">Receipts</caption>
            <thead className="border-b border-border text-left text-2xs uppercase tracking-wide text-text-subtle">
              <tr>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Receipt
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Transaction
                </th>
                <th scope="col" className="hidden px-3 py-2.5 font-medium md:table-cell">
                  Party
                </th>
                <th scope="col" className="hidden px-3 py-2.5 font-medium sm:table-cell">
                  Issued by
                </th>
                <th scope="col" className="hidden px-3 py-2.5 font-medium sm:table-cell">
                  Date
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {receipts.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2.5 font-mono text-xs whitespace-nowrap">
                    {r.issuedBy === "MANAGEMENT" ? (
                      <a
                        href={`/receipts/${r.receiptNumber}`}
                        className="text-accent hover:underline"
                      >
                        {r.receiptNumber}
                      </a>
                    ) : (
                      r.receiptNumber
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs whitespace-nowrap">
                    <Link
                      href={`/ledger/${r.transactionId}`}
                      className="hover:text-accent hover:underline"
                    >
                      {r.transaction.reference}
                    </Link>
                  </td>
                  <td className="hidden max-w-48 truncate px-3 py-2.5 md:table-cell">
                    {r.transaction.customerRef?.displayName ?? "—"}
                  </td>
                  <td className="hidden px-3 py-2.5 text-text-muted sm:table-cell">
                    {SOURCE[r.issuedBy]}
                  </td>
                  <td className="hidden px-3 py-2.5 whitespace-nowrap text-text-muted sm:table-cell">
                    {day(r.issuedAt)}
                  </td>
                  <td className="tabular px-3 py-2.5 text-right whitespace-nowrap">
                    {fcfa(r.transaction.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
