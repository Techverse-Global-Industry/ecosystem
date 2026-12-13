import { getT } from "../../../i18n/server.ts";
import type { Metadata } from "next";
import { FileDown, FileSpreadsheet } from "lucide-react";
import { BarList, ButtonLink, StatTile, fmt } from "@techverse/ui";
import { ledgerSetup, parseFilters, report } from "@techverse/domain-ledger";
import { TxnTable } from "../../../components/ledger/txn-table.tsx";
import { LedgerFilterBar } from "../../../components/shell/filters.tsx";
import { PageHeader, Panel } from "../../../components/shell/page-header.tsx";
import { db } from "../../../server/db.ts";
import { fcfa, withParams } from "../../../server/format.ts";
import { requirePageRole } from "../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.reports.title };
}

/** Spec §26: filtered reports with CSV/PDF export. Totals count verified records only. */
export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/reports");
  const { t: msg } = await getT();
  const m = msg.reports;
  const o = msg.overview;
  const f = parseFilters(await searchParams);
  const [{ rows, totals: t }, setup] = await Promise.all([
    report(db, actor, f),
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
        description={rows.length === 1 ? m.matchOne : fmt(m.match, { n: rows.length })}
        actions={
          <>
            <ButtonLink
              href={withParams("/reports/export", { ...params, format: "csv" })}
              size="sm"
              variant="secondary"
              icon={<FileSpreadsheet className="size-4" />}
              download
            >
              CSV
            </ButtonLink>
            <ButtonLink
              href={withParams("/reports/export", { ...params, format: "pdf" })}
              size="sm"
              variant="secondary"
              icon={<FileDown className="size-4" />}
              download
            >
              PDF
            </ButtonLink>
          </>
        }
      />
      <LedgerFilterBar
        action="/reports"
        values={params}
        businesses={setup.businesses}
        categories={setup.categories}
        properties={setup.properties.map((p) => ({ id: p.id, name: p.label }))}
      />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile label={o.incomeVerified} value={fcfa(t.income)} />
        <StatTile label={o.expensesVerified} value={fcfa(t.expense)} />
        <StatTile label={o.net} value={fcfa(t.net)} />
        <StatTile label={m.pending} value={String(t.pendingCount)} footer={fcfa(t.pendingAmount)} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title={m.incomeByBusiness}>
          {t.incomeByBusiness.length ? (
            <BarList items={t.incomeByBusiness} format={fcfa} />
          ) : (
            <p className="text-sm text-text-muted">{msg.common.none}</p>
          )}
        </Panel>
        <Panel title={o.byProperty}>
          {t.incomeByProperty.length ? (
            <BarList items={t.incomeByProperty} format={fcfa} />
          ) : (
            <p className="text-sm text-text-muted">{msg.common.none}</p>
          )}
        </Panel>
        <Panel title={o.expensesByCategory}>
          {t.expenseByCategory.length ? (
            <BarList items={t.expenseByCategory} format={fcfa} />
          ) : (
            <p className="text-sm text-text-muted">{msg.common.none}</p>
          )}
        </Panel>
      </div>
      <div className="mt-4">
        {rows.length > 0 ? (
          <TxnTable rows={rows.slice(0, 200)} caption={m.caption} />
        ) : (
          <p className="text-sm text-text-muted">{m.noMatch}</p>
        )}
        {rows.length > 200 && (
          <p className="mt-2 text-xs text-text-subtle">{fmt(m.first200, { n: rows.length })}</p>
        )}
      </div>
    </div>
  );
}
