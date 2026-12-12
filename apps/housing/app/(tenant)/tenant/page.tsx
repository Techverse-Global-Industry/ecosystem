import { getT } from "../../../i18n/server.ts";
import type { Metadata } from "next";
import { Bell, CalendarClock, FileText, Receipt, Upload } from "lucide-react";
import { ButtonLink, EmptyState, StatusBadge } from "@techverse/ui";
import { getTenantDashboard } from "@techverse/domain-tenancy";
import { db } from "../../../server/db.ts";
import { fcfa, shortDate } from "../../../server/format.ts";
import { requirePageRole } from "../../../server/guard.ts";
import { SiteHeader } from "../../../components/site/header.tsx";
import { SignOutButton } from "../../../components/auth/sign-out-button.tsx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.tenant.title };
}

export default async function TenantHome({
  searchParams,
}: {
  searchParams: Promise<{ paid?: string }>;
}) {
  const actor = await requirePageRole(["TENANT"], "/tenant");
  const [dash, sp, { t: msg, locale }] = await Promise.all([
    getTenantDashboard(db, actor),
    searchParams,
    getT(),
  ]);
  const m = msg.tenant;
  const paid = sp.paid;
  const t = dash?.active;
  const overdue = t?.nextDueDate && t.nextDueDate < new Date(new Date().toDateString());
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-text-muted">{m.welcomeBack}</p>
            <h1 className="font-display text-2xl font-bold">
              {dash?.tenant.fullName ?? actor.label}
            </h1>
          </div>
          <div className="flex gap-2">
            <ButtonLink href="/account/security" variant="secondary" size="sm">
              {m.security}
            </ButtonLink>
            <SignOutButton />
          </div>
        </div>
        {paid && (
          <p
            role="status"
            className="mt-6 rounded-xl bg-success-soft px-4 py-3 text-sm text-success"
          >
            {m.paid}
          </p>
        )}

        {!t ? (
          <EmptyState className="mt-8" title={m.noTenancy} description={m.noTenancyBody} />
        ) : (
          <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <section
              className="rounded-3xl bg-[linear-gradient(135deg,#12129e_0%,#090985_60%,#1a7f8e_140%)] p-6 text-white"
              aria-labelledby="due"
            >
              <p className="text-sm text-white/75">
                {t.unit.property.title} · {t.unit.name}
              </p>
              <p className="text-xs text-white/60">
                {t.unit.property.area}, {t.unit.property.city} · {t.reference}
              </p>
              <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p id="due" className="text-xs tracking-widest text-white/65 uppercase">
                    {overdue ? m.overdueSince : m.nextDue}
                  </p>
                  <p className="mt-1 font-display text-4xl font-bold tabular">
                    {fcfa(t.rentAmount)}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-white/85">
                    <CalendarClock className="size-4" aria-hidden="true" />{" "}
                    {t.nextDueDate ? shortDate(t.nextDueDate, locale) : "—"}
                  </p>
                </div>
                <ButtonLink
                  href="/tenant/pay"
                  variant="glass"
                  size="lg"
                  icon={<Upload className="size-4" />}
                >
                  {m.submit}
                </ButtonLink>
              </div>
            </section>
            <section className="rounded-3xl border border-border bg-surface" aria-labelledby="hist">
              <h2 id="hist" className="border-b border-border px-5 py-4 text-sm font-semibold">
                {m.history}
              </h2>
              <ul className="divide-y divide-border">
                {t.payments.length === 0 && (
                  <li className="px-5 py-4 text-sm text-text-muted">{m.noPayments}</li>
                )}
                {t.payments.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                    <Receipt className="size-5 shrink-0 text-text-muted" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {shortDate(p.periodStart, locale)} – {shortDate(p.periodEnd, locale)} ·{" "}
                        {fcfa(p.amount)}
                      </p>
                      <p className="truncate text-xs text-text-muted">
                        {p.status === "REJECTED" ? p.rejectionReason : p.reference}
                      </p>
                    </div>
                    {p.receipt ? (
                      <a
                        href={`/tenant/receipts/${p.receipt.receiptNumber}`}
                        className="text-xs font-semibold text-accent hover:underline"
                      >
                        {m.receipt}
                      </a>
                    ) : (
                      <StatusBadge status={p.status} label={m.paymentStatus[p.status]} />
                    )}
                  </li>
                ))}
              </ul>
            </section>
            <section
              className="rounded-3xl border border-border bg-surface p-5"
              aria-labelledby="docs"
            >
              <h2 id="docs" className="text-sm font-semibold">
                {m.documents}
              </h2>
              {t.documents.length ? (
                <ul className="mt-3 space-y-2">
                  {t.documents.map((d) => (
                    <li key={d.id} className="flex items-center gap-2 text-sm">
                      <FileText className="size-4 text-text-muted" />
                      {d.title}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-text-muted">{m.noDocuments}</p>
              )}
            </section>
            <section
              className="rounded-3xl border border-border bg-surface p-5"
              aria-labelledby="notes"
            >
              <h2 id="notes" className="flex items-center gap-2 text-sm font-semibold">
                <Bell className="size-4" /> {m.updates}
              </h2>
              {dash?.notifications.length ? (
                <ul className="mt-3 space-y-3">
                  {dash.notifications.map((n) => (
                    <li key={n.id} className="text-sm">
                      <p className="font-medium">{n.title}</p>
                      <p className="text-text-muted">{n.body}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-text-muted">{m.noUpdates}</p>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
