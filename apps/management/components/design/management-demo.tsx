"use client";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Building2,
  ClipboardCheck,
  FileText,
  History,
  KanbanSquare,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  Receipt,
  Search,
  Sun,
  Wallet,
} from "lucide-react";
import {
  AnimatePresence,
  BarList,
  Button,
  CommandPalette,
  DataTable,
  Kbd,
  StatTile,
  StatusBadge,
  Tabs,
  cn,
  motion,
  type Column,
  type Command,
} from "@techverse/ui";
import { IncomeExpenseChart } from "./chart.tsx";
import { PlanningBoard } from "./planning-board.tsx";
import { TransactionPanel } from "./transaction-panel.tsx";
import { computeKpis, fmt, fmtDate, monthly, txns as initialTxns, type Txn } from "./fixtures.ts";

const nav = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "verify", label: "Verification queue", icon: ClipboardCheck, badge: true },
  { id: "ledger", label: "Ledger", icon: Wallet },
  { id: "receipts", label: "Receipts", icon: Receipt },
  { id: "planning", label: "Planning", icon: KanbanSquare },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "audit", label: "Audit trail", icon: History },
  { id: "businesses", label: "Businesses", icon: Building2 },
];

/** TG Management working screen: shell, KPIs, verification queue, record panel, planning. Sample data. */
export function ManagementDemo() {
  const [mode, setMode] = useState<"dark" | "light">("dark");
  const [rows, setRows] = useState<Txn[]>(initialTxns);
  const [business, setBusiness] = useState<"ALL" | "TVG" | "TGH">("ALL");
  const [tab, setTab] = useState("pending");
  const [selected, setSelected] = useState<string | null>(null);
  // Open a record by default only where it fits beside the list (wide screens).
  useEffect(() => {
    if (window.matchMedia("(min-width: 1280px)").matches) setSelected("TGM-TXN-2026-000831");
  }, []);
  const [palette, setPalette] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  const scoped = useMemo(
    () => rows.filter((r) => business === "ALL" || r.business === business),
    [rows, business],
  );
  const kpi = computeKpis(scoped);
  const chart = monthly.map((m) =>
    m.month === "Dec" ? { ...m, income: kpi.income, expense: kpi.expense } : m,
  );
  const byCategory = Object.entries(
    scoped
      .filter((r) => r.status === "VERIFIED" && r.direction === "INCOME")
      .reduce<Record<string, number>>(
        (a, r) => (
          (a[r.property ?? r.category] = (a[r.property ?? r.category] ?? 0) + r.amount),
          a
        ),
        {},
      ),
  )
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);

  const visible = scoped.filter((r) =>
    tab === "pending"
      ? r.status === "PENDING_VERIFICATION"
      : tab === "verified"
        ? r.status === "VERIFIED"
        : tab === "rejected"
          ? r.status === "REJECTED"
          : true,
  );
  const current = rows.find((r) => r.ref === selected) ?? null;
  const pendingCount = scoped.filter((r) => r.status === "PENDING_VERIFICATION").length;

  const decide = (ref: string, status: "VERIFIED" | "REJECTED") =>
    setRows((rs) =>
      rs.map((r) => (r.ref === ref ? { ...r, status, verifiedBy: "Kossi Agbo" } : r)),
    );

  const columns: Column<Txn>[] = [
    {
      key: "ref",
      header: "Reference",
      cell: (r) => (
        <span className="font-mono text-xs text-text-muted">{r.ref.replace("TGM-TXN-", "")}</span>
      ),
      sortValue: (r) => r.ref,
    },
    {
      key: "party",
      header: "Party",
      cell: (r) => <span className="block max-w-48 truncate">{r.party}</span>,
      sortValue: (r) => r.party,
    },
    {
      key: "cat",
      header: "Category",
      cell: (r) => <span className="text-text-muted">{r.category}</span>,
      hideOnMobile: true,
      sortValue: (r) => r.category,
    },
    {
      key: "date",
      header: "Date",
      cell: (r) => <span className="text-text-muted">{fmtDate(r.date)}</span>,
      hideOnMobile: true,
      sortValue: (r) => r.date,
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      cell: (r) => (
        <span className={cn("font-mono", r.direction === "EXPENSE" && "text-text-muted")}>
          {r.direction === "EXPENSE" ? "−" : "+"}
          {fmt(r.amount)}
        </span>
      ),
      sortValue: (r) => r.amount,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => <StatusBadge status={r.status} />,
      sortValue: (r) => r.status,
    },
  ];

  const commands: Command[] = [
    ...rows.slice(0, 6).map((r) => ({
      id: r.ref,
      group: "Transactions",
      label: `${r.ref} · ${r.party}`,
      hint: fmt(r.amount),
      icon: <FileText className="size-4" />,
      keywords: [r.category],
      run: () => setSelected(r.ref),
    })),
    {
      id: "new",
      group: "Actions",
      label: "Record a transaction",
      icon: <Plus className="size-4" />,
      run: () => {},
    },
    {
      id: "pending",
      group: "Actions",
      label: "Open verification queue",
      icon: <ClipboardCheck className="size-4" />,
      run: () => setTab("pending"),
    },
    {
      id: "mode",
      group: "Actions",
      label: `Switch to ${mode === "dark" ? "light" : "dark"} mode`,
      icon: mode === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />,
      run: () => setMode((m) => (m === "dark" ? "light" : "dark")),
    },
  ];

  const Sidebar = (
    <nav aria-label="TG Management" className="flex h-full flex-col gap-1 p-3">
      <div className="mb-4 flex items-center gap-2.5 px-2 pt-1">
        <Image
          src="/assets/brand/techverse-emblem.png"
          alt=""
          width={480}
          height={428}
          className="h-7 w-auto"
        />
        <div className="leading-tight">
          <p className="text-sm font-semibold">TG Management</p>
          <p className="text-2xs text-text-subtle">TechVerse Global</p>
        </div>
      </div>
      {nav.map(({ id, label, icon: Icon, badge }) => {
        const active = id === "overview";
        return (
          <a
            key={id}
            href={`#${id}`}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors",
              active
                ? "bg-surface-2 text-text"
                : "text-text-muted hover:bg-surface-2/60 hover:text-text",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            <span className="flex-1">{label}</span>
            {badge && pendingCount > 0 && (
              <span className="tabular rounded-full bg-accent-soft px-1.5 text-xs font-medium text-accent">
                {pendingCount}
              </span>
            )}
          </a>
        );
      })}
      <div className="mt-auto rounded-lg border border-border p-3 text-xs text-text-muted">
        <p className="font-medium text-text">6 equal admins</p>
        <p className="mt-0.5">Every action is attributed to a named account.</p>
      </div>
    </nav>
  );

  return (
    <div
      data-mode={mode}
      className="overflow-hidden rounded-2xl border border-border bg-bg text-text shadow-2xl"
    >
      <div className="flex h-[min(860px,100dvh)] min-h-[640px]">
        {/* sidebar */}
        <aside className="hidden w-60 shrink-0 border-r border-border bg-bg-elevated lg:block">
          {Sidebar}
        </aside>
        <AnimatePresence>
          {navOpen && (
            <motion.div
              className="fixed inset-0 z-50 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <button
                aria-label="Close menu"
                className="absolute inset-0 bg-[var(--tv-overlay)]"
                onClick={() => setNavOpen(false)}
              />
              <motion.div
                data-mode={mode}
                className="absolute inset-y-0 left-0 w-72 border-r border-border bg-bg-elevated text-text"
                initial={{ x: -288 }}
                animate={{ x: 0 }}
                exit={{ x: -288 }}
                transition={{ type: "spring", stiffness: 420, damping: 40 }}
              >
                {Sidebar}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* top bar */}
          <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 sm:px-4">
            <button
              className="grid size-11 place-items-center rounded-lg text-text-muted hover:bg-surface-2 lg:hidden"
              aria-label="Open menu"
              onClick={() => setNavOpen(true)}
            >
              <Menu className="size-5" />
            </button>
            <label className="sr-only" htmlFor="biz">
              Business
            </label>
            <select
              id="biz"
              value={business}
              onChange={(e) => setBusiness(e.target.value as typeof business)}
              className="h-9 rounded-lg border border-border bg-surface px-2.5 text-sm outline-none focus:border-accent"
            >
              <option value="ALL">All businesses</option>
              <option value="TVG">TechVerse Global</option>
              <option value="TGH">TG Housing</option>
            </select>
            <button
              onClick={() => setPalette(true)}
              className="ml-auto flex h-9 min-w-0 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm text-text-subtle hover:border-border-strong sm:w-72"
            >
              <Search className="size-4 shrink-0" aria-hidden="true" />
              <span className="hidden flex-1 truncate text-left sm:block">
                Search or run a command
              </span>
              <Kbd className="hidden sm:inline-flex">⌘K</Kbd>
            </button>
            <button
              onClick={() => setMode((m) => (m === "dark" ? "light" : "dark"))}
              aria-label={`Switch to ${mode === "dark" ? "light" : "dark"} mode`}
              className="grid size-9 place-items-center rounded-lg text-text-muted hover:bg-surface-2 hover:text-text"
            >
              {mode === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <span
              title="Kossi Agbo · 2FA verified"
              className="grid size-8 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent"
            >
              KA
            </span>
          </header>

          <div className="flex min-h-0 flex-1">
            <main className="min-w-0 flex-1 overflow-y-auto">
              <div className="space-y-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h1 className="text-xl font-semibold tracking-tight">Overview</h1>
                    <p className="text-sm text-text-muted">
                      December 2026 ·{" "}
                      {business === "ALL"
                        ? "All businesses"
                        : business === "TVG"
                          ? "TechVerse Global"
                          : "TG Housing"}{" "}
                      · <span className="text-warning">sample data</span>
                    </p>
                  </div>
                  <Button size="sm" icon={<Plus className="size-4" />}>
                    Record transaction
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                  <StatTile
                    label="Income · verified"
                    value={fmt(kpi.income)}
                    trend={chart.map((m) => m.income)}
                  />
                  <StatTile
                    label="Expenses · verified"
                    value={fmt(kpi.expense)}
                    trend={chart.map((m) => m.expense)}
                    goodWhen="down"
                  />
                  <StatTile
                    label="Net movement"
                    value={fmt(kpi.net)}
                    footer="Income minus expenses"
                  />
                  <StatTile
                    label="Pending verification"
                    value={String(kpi.pendingCount)}
                    footer={`${fmt(kpi.pendingAmount)} awaiting review`}
                  />
                </div>

                <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
                  <section
                    className="rounded-xl border border-border bg-surface p-4"
                    aria-labelledby="chart-h"
                  >
                    <h2 id="chart-h" className="mb-3 text-sm font-semibold">
                      Income vs expenses
                    </h2>
                    <IncomeExpenseChart data={chart} />
                  </section>
                  <section
                    className="rounded-xl border border-border bg-surface p-4"
                    aria-labelledby="by-h"
                  >
                    <h2 id="by-h" className="mb-4 text-sm font-semibold">
                      Verified income by source
                    </h2>
                    {byCategory.length ? (
                      <BarList items={byCategory} format={fmt} />
                    ) : (
                      <p className="text-sm text-text-muted">No verified income yet.</p>
                    )}
                  </section>
                </div>

                <section id="verify" aria-labelledby="queue-h" className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 id="queue-h" className="text-sm font-semibold">
                      Transactions
                    </h2>
                    <p className="hidden text-xs text-text-subtle sm:block">
                      Click a row · <Kbd>Enter</Kbd> to open
                    </p>
                  </div>
                  <Tabs
                    label="Filter transactions"
                    value={tab}
                    onChange={setTab}
                    items={[
                      { value: "pending", label: "Pending", count: pendingCount },
                      { value: "verified", label: "Verified" },
                      { value: "rejected", label: "Rejected" },
                      { value: "all", label: "All", count: scoped.length },
                    ]}
                  />
                  <DataTable
                    caption="Transactions"
                    density="compact"
                    columns={columns}
                    rows={visible}
                    rowKey={(r) => r.ref}
                    onRowClick={(r) => setSelected(r.ref)}
                    selectedKey={selected}
                  />
                </section>

                <section id="planning" aria-labelledby="plan-h" className="space-y-3">
                  <h2 id="plan-h" className="text-sm font-semibold">
                    Planning
                  </h2>
                  <PlanningBoard />
                </section>
              </div>
            </main>

            {/* record panel: side panel on wide screens, sheet on small ones */}
            <AnimatePresence>
              {current && (
                <motion.div
                  key="panel"
                  className="fixed inset-x-0 bottom-0 z-40 h-[85dvh] overflow-hidden rounded-t-2xl border-t border-border shadow-2xl xl:static xl:h-auto xl:w-[380px] xl:rounded-none xl:border-t-0 xl:border-l xl:shadow-none"
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 24 }}
                  transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
                  data-mode={mode}
                >
                  <TransactionPanel
                    key={current.ref + current.status}
                    txn={current}
                    onClose={() => setSelected(null)}
                    onDecide={decide}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      <CommandPalette commands={commands} open={palette} onOpenChange={setPalette} />
    </div>
  );
}
