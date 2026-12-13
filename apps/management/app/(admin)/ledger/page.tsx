import { getT } from "../../../i18n/server.ts";
import type { Metadata } from "next";
import { Download, Plus, Wallet } from "lucide-react";
import { ButtonLink, EmptyState, fmt } from "@techverse/ui";
import { ledgerSetup, listTransactions, parseFilters } from "@techverse/domain-ledger";
import { LedgerFilterBar } from "../../../components/shell/filters.tsx";
import { PageHeader } from "../../../components/shell/page-header.tsx";
import { TxnTable } from "../../../components/ledger/txn-table.tsx";
import { db } from "../../../server/db.ts";
import { withParams } from "../../../server/format.ts";
import { requirePageRole } from "../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.ledger.title };
}

export default async function LedgerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/ledger");
  const { t } = await getT();
  const m = t.ledger;
  const f = parseFilters(await searchParams);
  const [{ rows, total, pages }, setup] = await Promise.all([
    listTransactions(db, actor, f),
    ledgerSetup(db, actor),
  ]);
  const params = {
    from: f.from,
    to: f.to,
    business: f.business,
    category: f.category,
    status: f.status,
    direction: f.direction,
    property: f.property,
    q: f.q,
  };
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title={m.title}
        description={`${total === 1 ? m.one : fmt(m.many, { n: total })} · ${m.lead}`}
        actions={
          <>
            <ButtonLink
              href={withParams("/reports", params)}
              size="sm"
              variant="secondary"
              icon={<Download className="size-4" />}
            >
              {m.export}
            </ButtonLink>
            <ButtonLink href="/ledger/new" size="sm" icon={<Plus className="size-4" />}>
              {t.common.recordTxn}
            </ButtonLink>
          </>
        }
      />
      <LedgerFilterBar
        action="/ledger"
        values={params}
        businesses={setup.businesses}
        categories={setup.categories}
        properties={setup.properties.map((p) => ({ id: p.id, name: p.label }))}
      />
      {rows.length === 0 ? (
        <EmptyState
          icon={<Wallet className="size-5" />}
          title={m.noMatchTitle}
          description={m.noMatchBody}
        />
      ) : (
        <TxnTable rows={rows} caption={m.caption} />
      )}
      {pages > 1 && (
        <nav aria-label={t.common.pages} className="mt-4 flex items-center justify-between text-sm">
          <span className="text-text-muted">{fmt(t.common.pageOf, { page: f.page, pages })}</span>
          <span className="flex gap-2">
            {f.page > 1 && (
              <ButtonLink
                size="sm"
                variant="secondary"
                href={withParams("/ledger", { ...params, page: f.page - 1 })}
              >
                {t.common.previous}
              </ButtonLink>
            )}
            {f.page < pages && (
              <ButtonLink
                size="sm"
                variant="secondary"
                href={withParams("/ledger", { ...params, page: f.page + 1 })}
              >
                {t.common.next}
              </ButtonLink>
            )}
          </span>
        </nav>
      )}
    </div>
  );
}
