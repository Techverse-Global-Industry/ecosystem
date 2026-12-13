import { getT } from "../../../i18n/server.ts";
import type { Metadata } from "next";
import Link from "next/link";
import { Receipt } from "lucide-react";
import { EmptyState } from "@techverse/ui";
import { listReceipts } from "@techverse/domain-ledger";
import { PageHeader } from "../../../components/shell/page-header.tsx";
import { db } from "../../../server/db.ts";
import { day, fcfa } from "../../../server/format.ts";
import { requirePageRole } from "../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.receiptsPage.title };
}

/** Spec §23: every receipt links to the transaction it came from. */
export default async function ReceiptsPage() {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/receipts");
  const [receipts, { t, locale }] = await Promise.all([listReceipts(db, actor), getT()]);
  const m = t.receiptsPage;
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={m.title} description={m.lead} />
      {receipts.length === 0 ? (
        <EmptyState
          icon={<Receipt className="size-5" />}
          title={m.emptyTitle}
          description={m.emptyBody}
        />
      ) : (
        <div className="relative overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-sm">
            <caption className="sr-only">{m.caption}</caption>
            <thead className="border-b border-border text-left text-2xs uppercase tracking-wide text-text-subtle">
              <tr>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  {m.receipt}
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  {m.transaction}
                </th>
                <th scope="col" className="hidden px-3 py-2.5 font-medium md:table-cell">
                  {m.party}
                </th>
                <th scope="col" className="hidden px-3 py-2.5 font-medium sm:table-cell">
                  {m.issuedBy}
                </th>
                <th scope="col" className="hidden px-3 py-2.5 font-medium sm:table-cell">
                  {m.date}
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">
                  {m.amount}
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
                    {t.source[r.issuedBy]}
                  </td>
                  <td className="hidden px-3 py-2.5 whitespace-nowrap text-text-muted sm:table-cell">
                    {day(r.issuedAt, locale)}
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
