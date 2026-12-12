import type { Metadata } from "next";
import { Bell, Download, Package, Receipt } from "lucide-react";
import { ButtonLink, EmptyState, StatusBadge, fmt } from "@techverse/ui";
import { listMyOrders } from "@techverse/domain-catalog";
import { hasRole } from "@techverse/platform-auth";
import { SiteHeader } from "../../components/site/header.tsx";
import { SignOutButton } from "../../components/auth/sign-out-button.tsx";
import { db } from "../../server/db.ts";
import { fcfa, shortDate } from "../../server/format.ts";
import { requirePageRole } from "../../server/guard.ts";
import { getT } from "../../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.account.title };
}

export default async function AccountPage() {
  const actor = await requirePageRole(["CUSTOMER", "CONTENT_ADMIN"], "/account");
  const { t, locale } = await getT();
  const m = t.account;
  const isCustomer = hasRole(actor, "TECHVERSE", "CUSTOMER");
  const [orders, notes] = await Promise.all([
    isCustomer ? listMyOrders(db, actor) : Promise.resolve([]),
    db.notification.findMany({
      where: { recipientUserId: actor.userId, app: "TECHVERSE", channel: "IN_APP" },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-display-sm font-semibold tracking-tight">{m.title}</h1>
            <p className="mt-1 text-text-muted">{actor.label}</p>
          </div>
          <div className="flex gap-2">
            <ButtonLink href="/account/security" variant="secondary" size="sm">
              {m.security}
            </ButtonLink>
            <SignOutButton />
          </div>
        </div>

        {notes.length > 0 && (
          <section aria-labelledby="notes" className="mt-8">
            <h2 id="notes" className="flex items-center gap-2 text-sm font-semibold">
              <Bell className="size-4" /> {m.updates}
            </h2>
            <ul className="mt-3 space-y-2">
              {notes.map((n) => (
                <li key={n.id} className="rounded-xl border border-border bg-surface p-4 text-sm">
                  <p className="font-medium">{n.title}</p>
                  <p className="mt-0.5 text-text-muted">{n.body}</p>
                  <p className="mt-1 text-xs text-text-subtle">{shortDate(n.createdAt, locale)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="orders" className="mt-10">
          <h2 id="orders" className="flex items-center gap-2 text-sm font-semibold">
            <Package className="size-4" /> {m.orders}
          </h2>
          {orders.length ? (
            <ul className="mt-3 space-y-3">
              {orders.map((o) => {
                const owned = o.status === "PAID" && o.entitlement && !o.entitlement.revokedAt;
                return (
                  <li key={o.id} className="rounded-2xl border border-border bg-surface p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <a
                          href={`/projects/${o.project.slug}`}
                          className="font-display font-semibold hover:text-accent"
                        >
                          {o.project.title}
                        </a>
                        <p className="mt-0.5 text-xs text-text-subtle">
                          {o.reference} · {shortDate(o.createdAt, locale)} · {fcfa(o.amount)}
                        </p>
                      </div>
                      <StatusBadge
                        status={o.status === "PAID" ? "VERIFIED" : o.status}
                        label={m.status[o.status]}
                      />
                    </div>
                    {o.payments[0]?.status === "REJECTED" && o.status === "PENDING_PAYMENT" && (
                      <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
                        {fmt(m.lastRejected, { reason: o.payments[0].rejectionReason ?? "" })}
                      </p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {owned &&
                        o.project.files.map((f) => (
                          <ButtonLink
                            key={f.id}
                            href={`/files/${f.id}`}
                            size="sm"
                            variant="secondary"
                            icon={<Download className="size-4" />}
                          >
                            {f.fileName}
                          </ButtonLink>
                        ))}
                      {o.receipt && (
                        <ButtonLink
                          href={`/account/orders/${o.reference}/receipt`}
                          size="sm"
                          variant="ghost"
                          icon={<Receipt className="size-4" />}
                        >
                          {fmt(m.receipt, { n: o.receipt.receiptNumber })}
                        </ButtonLink>
                      )}
                      {!owned && (
                        <ButtonLink
                          href={`/account/orders/${o.reference}`}
                          size="sm"
                          variant={o.status === "PENDING_PAYMENT" ? "primary" : "ghost"}
                        >
                          {o.status === "PENDING_PAYMENT" ? m.payNow : m.viewOrder}
                        </ButtonLink>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              className="mt-3"
              icon={<Package className="size-5" />}
              title={m.noOrders}
              description={m.noOrdersBody}
              action={
                <ButtonLink href="/projects" size="sm">
                  {m.browse}
                </ButtonLink>
              }
            />
          )}
        </section>
      </div>
    </main>
  );
}
