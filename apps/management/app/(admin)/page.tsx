import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Building2, Home, Plus } from "lucide-react";
import { BarList, ButtonLink, EmptyState, StatTile, Timeline } from "@techverse/ui";
import { dashboard, ledgerSetup, parseFilters } from "@techverse/domain-ledger";
import { IncomeExpenseChart } from "../../components/design/chart.tsx";
import { LedgerFilterBar } from "../../components/shell/filters.tsx";
import { PageHeader, Panel } from "../../components/shell/page-header.tsx";
import { auditHref, auditLabel } from "../../server/audit-labels.ts";
import { db } from "../../server/db.ts";
import { dateTime, day, fcfa, withParams } from "../../server/format.ts";
import { requirePageRole } from "../../server/guard.ts";

export const metadata: Metadata = { title: "Overview" };

/** Spec §26: every figure is computed from ledger rows (verified only) or the latest TG Housing snapshot. */
export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/");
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
        title="Overview"
        description={
          <>
            {day(d.range.from)} – {d.range.to ? day(d.range.to) : "today"} ·{" "}
            {biz?.name ?? "All businesses"} · verified records only
          </>
        }
        actions={
          <ButtonLink href="/ledger/new" size="sm" icon={<Plus className="size-4" />}>
            Record transaction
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
          label="Income · verified"
          value={fcfa(d.income)}
          trend={d.months.map((m) => m.income)}
          footer={`${d.verifiedCount} verified records`}
        />
        <StatTile
          label="Expenses · verified"
          value={fcfa(d.expense)}
          trend={d.months.map((m) => m.expense)}
          goodWhen="down"
        />
        <StatTile label="Net" value={fcfa(d.net)} footer="Income minus expenses" />
        <Link
          href="/verification"
          className="rounded-xl focus-visible:outline-2 focus-visible:outline-accent"
        >
          <StatTile
            label="Pending verification"
            value={String(d.pendingCount)}
            footer={`${fcfa(d.pendingAmount)} awaiting review →`}
          />
        </Link>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Income vs expenses · last 6 months">
          <IncomeExpenseChart data={d.months} />
        </Panel>
        <Panel title="Verified income by business">
          {d.incomeByBusiness.length ? (
            <BarList items={d.incomeByBusiness} format={fcfa} />
          ) : (
            <p className="text-sm text-text-muted">No verified income in this period.</p>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Income by property">
          {d.incomeByProperty.length ? (
            <BarList items={d.incomeByProperty} format={fcfa} />
          ) : (
            <p className="text-sm text-text-muted">No property income in this period.</p>
          )}
        </Panel>
        <Panel title="Expenses by category">
          {d.expenseByCategory.length ? (
            <BarList items={d.expenseByCategory} format={fcfa} />
          ) : (
            <p className="text-sm text-text-muted">No verified expenses in this period.</p>
          )}
        </Panel>
        <Panel title="Income by category">
          {d.incomeByCategory.length ? (
            <BarList items={d.incomeByCategory} format={fcfa} />
          ) : (
            <p className="text-sm text-text-muted">No verified income in this period.</p>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1fr_1fr]">
        <Panel
          title="TG Housing occupancy"
          actions={
            h && <span className="text-2xs text-text-subtle">as of {dateTime(h.capturedAt)}</span>
          }
        >
          {!h ? (
            <EmptyState
              icon={<Home className="size-5" />}
              title="No figures yet"
              description="TG Housing sends occupancy every 15 minutes through the worker."
            />
          ) : (
            <>
              <p className="tabular text-3xl font-semibold">{occupancy ?? 0}%</p>
              <p className="text-sm text-text-muted">
                {h.units.occupied} of {h.units.total} units occupied · {h.units.available} available
                · {h.activeTenancies} active tenancies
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
          title="Overdue rent"
          actions={
            h &&
            h.overdue.length > 0 && (
              <span className="tabular text-sm font-medium text-danger">{fcfa(overdueTotal)}</span>
            )
          }
        >
          {!h ? (
            <p className="text-sm text-text-muted">Waiting for the first TG Housing snapshot.</p>
          ) : h.overdue.length === 0 ? (
            <p className="text-sm text-text-muted">No tenancy is past its due date.</p>
          ) : (
            <ul className="divide-y divide-border">
              {h.overdue.slice(0, 8).map((o) => (
                <li key={o.tenancyId} className="flex items-start gap-3 py-2.5 text-sm">
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-danger"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{o.tenant}</p>
                    <p className="truncate text-xs text-text-muted">
                      {o.unit} · due {day(o.dueSince)}
                    </p>
                  </div>
                  <span className="tabular shrink-0">{fcfa(Number(o.rent.amount))}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel
          title="Recent activity"
          actions={
            <Link
              href="/audit"
              className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
            >
              Audit trail <ArrowRight className="size-3" />
            </Link>
          }
        >
          {d.recent.length === 0 ? (
            <p className="text-sm text-text-muted">Nothing yet.</p>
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
                          {auditLabel(a.action)}
                        </Link>
                      ) : (
                        auditLabel(a.action)
                      )}
                    </>
                  ),
                  meta: dateTime(a.occurredAt),
                };
              })}
            />
          )}
          {d.overdueTasks > 0 && (
            <Link
              href={withParams("/planning", {})}
              className="mt-4 flex items-center gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning"
            >
              <AlertTriangle className="size-4" /> {d.overdueTasks} task
              {d.overdueTasks > 1 ? "s" : ""} past due
            </Link>
          )}
        </Panel>
      </div>
    </div>
  );
}
