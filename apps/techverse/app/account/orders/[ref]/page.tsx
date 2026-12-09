import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, Download, Receipt, Smartphone } from "lucide-react";
import { ButtonLink, StatusBadge } from "@techverse/ui";
import { getOrderForCustomer } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { PaymentForm } from "../../../../components/catalog/payment-form.tsx";
import { db } from "../../../../server/db.ts";
import { fcfa, shortDate } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";

export const metadata: Metadata = { title: "Order" };

type Props = { params: Promise<{ ref: string }>; searchParams: Promise<{ submitted?: string }> };

export default async function OrderPage({ params, searchParams }: Props) {
  const { ref } = await params;
  const actor = await requirePageRole(["CUSTOMER", "CONTENT_ADMIN"], `/account/orders/${ref}`);
  const order = await getOrderForCustomer(db, actor, ref);
  if (!order) notFound();
  const sp = await searchParams;
  const last = order.payments[0];
  const instructions = process.env.TECHVERSE_PAYMENT_INSTRUCTIONS?.trim();
  const steps = [
    { label: "Order created", done: true },
    { label: "Payment submitted", done: order.status !== "PENDING_PAYMENT" },
    { label: "Verified by TechVerse", done: order.status === "PAID" },
    { label: "Download unlocked", done: order.status === "PAID" },
  ];

  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <a href="/account" className="text-sm text-text-muted hover:text-text">
          ← My account
        </a>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs text-text-subtle">{order.reference}</p>
            <h1 className="mt-1 font-display text-2xl font-semibold">{order.project.title}</h1>
            <p className="mt-1 text-text-muted">
              {fcfa(order.amount)} · ordered {shortDate(order.createdAt)}
            </p>
          </div>
          <StatusBadge
            status={order.status === "PAID" ? "VERIFIED" : order.status}
            label={
              order.status === "PAID"
                ? "Paid"
                : order.status === "PENDING_VERIFICATION"
                  ? "Under review"
                  : "Awaiting payment"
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
            Payment submitted. We’ll notify you here as soon as it’s verified.
          </p>
        )}

        {order.status === "PENDING_PAYMENT" && (
          <section className="mt-8 space-y-6" aria-labelledby="pay">
            {last?.status === "REJECTED" && (
              <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
                Your last payment wasn’t confirmed: {last.rejectionReason}. Please check and submit
                again.
              </p>
            )}
            <div className="rounded-2xl border border-border bg-surface p-5">
              <h2 id="pay" className="flex items-center gap-2 font-semibold">
                <Smartphone className="size-4" /> 1. Pay {fcfa(order.amount)}
              </h2>
              {instructions ? (
                <p className="mt-2 text-sm whitespace-pre-line text-text-muted">{instructions}</p>
              ) : (
                <p className="mt-2 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
                  Payment details haven’t been configured yet (TECHVERSE_PAYMENT_INSTRUCTIONS). Ask
                  a TechVerse admin for the Mobile Money account.
                </p>
              )}
              <p className="mt-2 text-sm text-text-muted">
                Use <span className="font-mono text-text">{order.reference}</span> as the payment
                note if you can.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="mb-4 font-semibold">2. Tell us about the payment</h2>
              <PaymentForm
                orderId={order.id}
                orderReference={order.reference}
                amount={order.amount.toFixed(0)}
              />
            </div>
          </section>
        )}

        {order.status === "PENDING_VERIFICATION" && last && (
          <section className="mt-8 rounded-2xl border border-border bg-surface p-5 text-sm">
            <h2 className="font-semibold">Payment under review</h2>
            <p className="mt-1 text-text-muted">
              Submitted {shortDate(last.createdAt)} · reference{" "}
              <span className="font-mono">{last.reference}</span>. A TechVerse admin checks it
              against the payment statement.
            </p>
          </section>
        )}

        {order.status === "PAID" && (
          <section className="mt-8 flex flex-wrap gap-2">
            <ButtonLink
              href={`/projects/${order.project.slug}`}
              icon={<Download className="size-4" />}
            >
              Go to downloads
            </ButtonLink>
            {order.receipt && (
              <ButtonLink
                href={`/account/orders/${order.reference}/receipt`}
                variant="secondary"
                icon={<Receipt className="size-4" />}
              >
                Receipt {order.receipt.receiptNumber}
              </ButtonLink>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
