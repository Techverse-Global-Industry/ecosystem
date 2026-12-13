import { getT } from "../../i18n/server.ts";
import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Building2, Home, Plus } from "lucide-react";
import {
  BarList,
  ButtonLink,
  EmptyState,
  StatTile,
  Timeline,
  fmt,
  intlLocale,
} from "@techverse/ui";
import { dashboard, ledgerSetup, parseFilters } from "@techverse/domain-ledger";
import { IncomeExpenseChart } from "../../components/design/chart.tsx";
import { LedgerFilterBar } from "../../components/shell/filters.tsx";
import { PageHeader, Panel } from "../../components/shell/page-header.tsx";
import { auditHref, auditLabel } from "../../server/audit-labels.ts";
import { db } from "../../server/db.ts";
import { dateTime, day, fcfa, withParams } from "../../server/format.ts";
import { requirePageRole } from "../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.overview.title };
}

/** Spec §26: every figure is computed from ledger rows (verified only) or the latest TG Housing snapshot. */
export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/");
  const { t, locale } = await getT();
  const o = t.overview;
  const f = parseFilters(await searchParams);
  const [d, setup] = await Promise.all([dashboard(db, actor, f), ledgerSetup(db, actor)]);
  const biz = setup.businesses.find((b) => b.id === f.business);
  const h = d.housing;
  const overdueTotal = h ? h.overdue.reduce((n, o) => n + Number(o.rent.amount), 0) : 0;
  const occupancy =
    h && h.units.total ? Math.round((h.units.occupied / h.units.total) * 100) : null;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title={o.title}
        description={
          <>
            {day(d.range.from, locale)} – {d.range.to ? day(d.range.to, locale) : t.common.today} ·{" "}
            {biz?.name ?? t.common.allBusinesses} · {t.common.verifiedOnly}
          </>
        }
        actions={
          <ButtonLink href="/ledger/new" size="sm" icon={<Plus className="size-4" />}>
            {t.common.recordTxn}
          </ButtonLink>
        }
      />
      <LedgerFilterBar
        action="/"
        values={{ from: f.from, to: f.to, business: f.business }}
        businesses={setup.businesses}
        show={{}}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile
          label={o.incomeVerified}
          value={fcfa(d.income)}
          trend={d.months.map((m) => m.income)}
          footer={fmt(o.verifiedRecords, { n: d.verifiedCount })}
        />
        <StatTile
          label={o.expensesVerified}
          value={fcfa(d.expense)}
          trend={d.months.map((m) => m.expense)}
          goodWhen="down"
        />
        <StatTile label={o.net} value={fcfa(d.net)} footer={o.netFooter} />
        <Link
          href="/verification"
          className="rounded-xl focus-visible:outline-2 focus-visible:outline-accent"
        >
          <StatTile
            label={o.pending}
            value={String(d.pendingCount)}
            footer={fmt(o.awaiting, { amount: fcfa(d.pendingAmount) })}
          />
        </Link>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title={o.chart}>
          <IncomeExpenseChart
            data={d.months}
            locale={intlLocale(locale)}
            labels={{
              aria: t.chart.aria,
              caption: t.chart.caption,
              month: t.chart.month,
              income: t.common.income,
              expenses: t.common.expenses,
            }}
          />
        </Panel>
        <Panel title={o.byBusiness}>
          {d.incomeByBusiness.length ? (
            <BarList items={d.incomeByBusiness} format={fcfa} />
          ) : (
            <p className="text-sm text-text-muted">{o.noIncome}</p>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title={o.byProperty}>
          {d.incomeByProperty.length ? (
            <BarList items={d.incomeByProperty} format={fcfa} />
          ) : (
            <p className="text-sm text-text-muted">{o.noPropertyIncome}</p>
          )}
        </Panel>
        <Panel title={o.expensesByCategory}>
          {d.expenseByCategory.length ? (
            <BarList items={d.expenseByCategory} format={fcfa} />
          ) : (
            <p className="text-sm text-text-muted">{o.noExpenses}</p>
          )}
        </Panel>
        <Panel title={o.incomeByCategory}>
          {d.incomeByCategory.length ? (
            <BarList items={d.incomeByCategory} format={fcfa} />
          ) : (
            <p className="text-sm text-text-muted">{o.noIncome}</p>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1fr_1fr]">
        <Panel
          title={o.occupancy}
          actions={
            h && (
              <span className="text-2xs text-text-subtle">
                {fmt(o.asOf, { date: dateTime(h.capturedAt, locale) })}
              </span>
            )
          }
        >
          {!h ? (
            <EmptyState
              icon={<Home className="size-5" />}
              title={o.noFigures}
              description={o.noFiguresBody}
            />
          ) : (
            <>
              <p className="tabular text-3xl font-semibold">{occupancy ?? 0}%</p>
              <p className="text-sm text-text-muted">
                {fmt(o.unitsLine, {
                  occupied: h.units.occupied,
                  total: h.units.total,
                  available: h.units.available,
                  active: h.activeTenancies,
                })}
              </p>
              <ul className="mt-4 space-y-2">
                {h.properties.map((p) => (
                  <li key={p.propertyId} className="text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="truncate">{p.label}</span>
                      <span className="tabular text-text-muted">
                        {p.occupied}/{p.units}
                      </span>
                    </div>
                    <div
                      className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${p.units ? (p.occupied / p.units) * 100 : 0}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
        <Panel
          title={o.overdue}
          actions={
            h &&
            h.overdue.length > 0 && (
              <span className="tabular text-sm font-medium text-danger">{fcfa(overdueTotal)}</span>
            )
          }
        >
          {!h ? (
            <p className="text-sm text-text-muted">{o.waitingSnapshot}</p>
          ) : h.overdue.length === 0 ? (
            <p className="text-sm text-text-muted">{o.noOverdue}</p>
          ) : (
            <ul className="divide-y divide-border">
              {h.overdue.slice(0, 8).map((od) => (
                <li key={od.tenancyId} className="flex items-start gap-3 py-2.5 text-sm">
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-danger"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{od.tenant}</p>
                    <p className="truncate text-xs text-text-muted">
                      {od.unit} · {fmt(o.due, { date: day(od.dueSince, locale) })}
                    </p>
                  </div>
                  <span className="tabular shrink-0">{fcfa(Number(od.rent.amount))}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel
          title={o.recent}
          actions={
            <Link
              href="/audit"
              className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
            >
              {t.nav.audit} <ArrowRight className="size-3" />
            </Link>
          }
        >
          {d.recent.length === 0 ? (
            <p className="text-sm text-text-muted">{t.common.nothingYet}</p>
          ) : (
            <Timeline
              items={d.recent.map((a) => {
                const href = auditHref(a.targetType, a.targetId);
                return {
                  id: String(a.id),
                  tone:
                    a.action.includes("rejected") || a.action.includes("cancelled")
                      ? "danger"
                      : a.action.includes("verified")
                        ? "success"
                        : "neutral",
                  icon: <Building2 className="size-3.5" />,
                  title: (
                    <>
                      <span className="font-medium">{a.actorLabel}</span>{" "}
                      {href ? (
                        <Link href={href} className="hover:underline">
                          {auditLabel(a.action, t)}
                        </Link>
                      ) : (
                        auditLabel(a.action, t)
                      )}
                    </>
                  ),
                  meta: dateTime(a.occurredAt, locale),
                };
              })}
            />
          )}
          {d.overdueTasks > 0 && (
            <Link
              href={withParams("/planning", {})}
              className="mt-4 flex items-center gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning"
            >
              <AlertTriangle className="size-4" />{" "}
              {d.overdueTasks > 1 ? fmt(o.tasksLate, { n: d.overdueTasks }) : o.oneTaskLate}
            </Link>
          )}
        </Panel>
      </div>
    </div>
  );
}
