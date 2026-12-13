import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, Download, Landmark, Receipt, Smartphone } from "lucide-react";
import { ButtonLink, StatusBadge, fmt, intlLocale } from "@techverse/ui";
import { getOrderForCustomer, nairaRate } from "@techverse/domain-catalog";
import { convertUp } from "@techverse/platform-payments";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { PaymentForm } from "../../../../components/catalog/payment-form.tsx";
import { db } from "../../../../server/db.ts";
import { fcfa, shortDate } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";
import { momoAccount, nairaAccount } from "../../../../server/payment.ts";
import { getT } from "../../../../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.order.title };
}

type Props = { params: Promise<{ ref: string }>; searchParams: Promise<{ submitted?: string }> };

export default async function OrderPage({ params, searchParams }: Props) {
  const { ref } = await params;
  const actor = await requirePageRole(["CUSTOMER", "CONTENT_ADMIN"], `/account/orders/${ref}`);
  const order = await getOrderForCustomer(db, actor, ref);
  if (!order) notFound();
  const [sp, { t, locale }] = await Promise.all([searchParams, getT()]);
  const m = t.order;
  const last = order.payments[0];
  const momo = momoAccount();
  const bank = nairaAccount();
  const fx = bank ? await nairaRate(db) : null;
  const naira = fx ? convertUp(order.amount.toFixed(2), fx.rate) : null;
  const ngn = (n: string) => `₦${Number(n).toLocaleString(intlLocale(locale))}`;
  const steps = [
    { label: m.stepCreated, done: true },
    { label: m.stepSubmitted, done: order.status !== "PENDING_PAYMENT" },
    { label: m.stepVerified, done: order.status === "PAID" },
    { label: m.stepUnlocked, done: order.status === "PAID" },
  ];

  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <a href="/account" className="text-sm text-text-muted hover:text-text">
          {m.back}
        </a>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs text-text-subtle">{order.reference}</p>
            <h1 className="mt-1 font-display text-2xl font-semibold">{order.project.title}</h1>
            <p className="mt-1 text-text-muted">
              {fmt(m.ordered, {
                amount: fcfa(order.amount),
                date: shortDate(order.createdAt, locale),
              })}
            </p>
          </div>
          <StatusBadge
            status={order.status === "PAID" ? "VERIFIED" : order.status}
            label={
              order.status === "PAID"
                ? m.paid
                : order.status === "PENDING_VERIFICATION"
                  ? m.review
                  : m.awaiting
            }
          />
        </div>

        <ol className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {steps.map((s) => (
            <li
              key={s.label}
              className={`flex items-center gap-2 rounded-xl border p-3 text-xs ${s.done ? "border-success/30 bg-success-soft text-success" : "border-border text-text-muted"}`}
            >
              {s.done ? (
                <CheckCircle2 className="size-4 shrink-0" />
              ) : (
                <Clock className="size-4 shrink-0" />
              )}{" "}
              {s.label}
            </li>
          ))}
        </ol>

        {sp.submitted && order.status === "PENDING_VERIFICATION" && (
          <p
            role="status"
            className="mt-6 rounded-xl bg-success-soft px-4 py-3 text-sm text-success"
          >
            {m.submitted}
          </p>
        )}

        {order.status === "PENDING_PAYMENT" && (
          <section className="mt-8 space-y-6" aria-labelledby="pay">
            {last?.status === "REJECTED" && (
              <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
                {fmt(m.rejected, { reason: last.rejectionReason ?? "" })}
              </p>
            )}
            <div className="rounded-2xl border border-border bg-surface p-5">
              <h2 id="pay" className="flex items-center gap-2 font-semibold">
                <Smartphone className="size-4" /> {fmt(m.step1, { amount: fcfa(order.amount) })}
              </h2>
              {momo ? (
                <dl className="mt-3 grid gap-2 rounded-xl bg-surface-2 p-4 text-sm">
                  <div>
                    <dt className="text-text-muted">{t.pay.momoTitle}</dt>
                    <dd className="font-mono text-lg font-semibold tracking-wide">{momo.number}</dd>
                  </div>
                  <div>
                    <dt className="text-text-muted">{t.pay.accountName}</dt>
                    <dd className="font-medium">{momo.name}</dd>
                  </div>
                </dl>
              ) : (
                <p className="mt-2 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
                  {t.pay.notConfigured}
                </p>
              )}
              <p className="mt-3 text-sm text-text-muted">
                {fmt(t.pay.noteRef, { ref: order.reference })}
              </p>
            </div>
            {bank && fx && naira && (
              <div className="rounded-2xl border border-border bg-surface p-5">
                <h2 className="flex items-center gap-2 font-semibold">
                  <Landmark className="size-4" /> {t.pay.nairaTitle}
                </h2>
                <p className="mt-2 font-display text-2xl font-semibold tabular">
                  {fmt(t.pay.nairaSend, { naira: ngn(naira) })}
                </p>
                <p className="text-xs text-text-muted">
                  {fmt(t.pay.nairaRate, {
                    fcfa: fcfa(order.amount),
                    rate: Number(fx.rate).toLocaleString(intlLocale(locale), {
                      maximumFractionDigits: 4,
                    }),
                    date: shortDate(fx.effectiveAt, locale),
                  })}
                </p>
                <dl className="mt-3 grid gap-2 rounded-xl bg-surface-2 p-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-text-muted">{t.pay.bankName}</dt>
                    <dd className="font-medium">{bank.bank}</dd>
                  </div>
                  <div>
                    <dt className="text-text-muted">{t.pay.accountNumber}</dt>
                    <dd className="font-mono text-lg font-semibold tracking-wide">{bank.number}</dd>
                  </div>
                  <div>
                    <dt className="text-text-muted">{t.pay.accountName}</dt>
                    <dd className="font-medium">{bank.name}</dd>
                  </div>
                </dl>
              </div>
            )}
            <div className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="mb-4 font-semibold">{m.step2}</h2>
              <PaymentForm
                orderId={order.id}
                orderReference={order.reference}
                amount={order.amount.toFixed(0)}
                naira={naira}
              />
            </div>
          </section>
        )}

        {order.status === "PENDING_VERIFICATION" && last && (
          <section className="mt-8 rounded-2xl border border-border bg-surface p-5 text-sm">
            <h2 className="font-semibold">{m.reviewTitle}</h2>
            <p className="mt-1 text-text-muted">
              {fmt(m.reviewBody, {
                date: shortDate(last.createdAt, locale),
                ref: last.reference ?? "",
              })}
            </p>
          </section>
        )}

        {order.status === "PAID" && (
          <section className="mt-8 flex flex-wrap gap-2">
            <ButtonLink
              href={`/projects/${order.project.slug}`}
              icon={<Download className="size-4" />}
            >
              {m.downloads}
            </ButtonLink>
            {order.receipt && (
              <ButtonLink
                href={`/account/orders/${order.reference}/receipt`}
                variant="secondary"
                icon={<Receipt className="size-4" />}
              >
                {fmt(t.account.receipt, { n: order.receipt.receiptNumber })}
              </ButtonLink>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
