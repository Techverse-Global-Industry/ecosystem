import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Field, Input, Select, fmt, intlLocale } from "@techverse/ui";
import { convertUp } from "@techverse/platform-payments";
import {
  getTenantDashboard,
  housingNairaRate,
  MAX_MONTHS_PER_PAYMENT,
  nextPeriodStart,
  rentPeriod,
} from "@techverse/domain-tenancy";
import { getT } from "../../../../i18n/server.ts";
import { db } from "../../../../server/db.ts";
import { fcfa } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";
import { momoAccount, nairaAccount } from "../../../../server/payment.ts";
import { CurrencyChoice } from "../../../../components/tenant/currency-choice.tsx";
import { payRentAction } from "../../../../server/actions/tenant.ts";
import { ActionForm } from "../../../../components/action-form.tsx";
import { SiteHeader } from "../../../../components/site/header.tsx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.pay.title };
}
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Rent is paid in whole months, one or several in advance (D-050); the server sets the amount. */
export default async function PayRent() {
  const actor = await requirePageRole(["TENANT"], "/tenant/pay");
  const [dash, { t: msg, locale }] = await Promise.all([getTenantDashboard(db, actor), getT()]);
  const m = msg.pay;
  const t = dash?.active;
  if (!t) redirect("/tenant");
  // Period dates are calendar dates (UTC midnight), so format them in UTC.
  const day = (d: Date) =>
    d.toLocaleDateString(intlLocale(locale), {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  const start = nextPeriodStart(t);
  const options = Array.from({ length: MAX_MONTHS_PER_PAYMENT }, (_, i) => {
    const months = i + 1;
    const { end } = rentPeriod(start, months);
    return { months, end, total: t.rentAmount.mul(months) };
  });
  const momo = momoAccount();
  const bank = nairaAccount();
  const fx = bank ? await housingNairaRate(db) : null;
  const ngn = (total: { toFixed(n: number): string }) =>
    fx ? `₦${Number(convertUp(total.toFixed(2), fx.rate)).toLocaleString(intlLocale(locale))}` : "";
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-xl px-5 py-8 sm:px-8">
        <a href="/tenant" className="text-sm text-text-muted hover:text-text">
          {m.back}
        </a>
        <h1 className="mt-3 font-display text-2xl font-bold">{m.title}</h1>
        <p className="mt-1 text-text-muted">
          {t.unit.property.title} · {t.unit.name} ·{" "}
          {fmt(msg.tenant.perMonth, { amount: fcfa(t.rentAmount) })}
        </p>
        <div className="mt-6 rounded-2xl border border-border bg-surface-2 p-4 text-sm">
          {momo ? (
            <dl className="grid gap-2">
              <div>
                <dt className="text-text-muted">{m.momoTitle}</dt>
                <dd className="font-mono text-lg font-semibold tracking-wide">{momo.number}</dd>
              </div>
              <div>
                <dt className="text-text-muted">{m.accountName}</dt>
                <dd className="font-medium">{momo.name}</dd>
              </div>
            </dl>
          ) : (
            <p className="text-warning">{m.notConfigured}</p>
          )}
        </div>
        {bank && fx && (
          <div className="mt-3 rounded-2xl border border-border bg-surface-2 p-4 text-sm">
            <p className="font-semibold">{m.nairaTitle}</p>
            <dl className="mt-2 grid gap-2 sm:grid-cols-3">
              <div>
                <dt className="text-text-muted">{m.bankName}</dt>
                <dd className="font-medium">{bank.bank}</dd>
              </div>
              <div>
                <dt className="text-text-muted">{m.accountNumber}</dt>
                <dd className="font-mono text-lg font-semibold tracking-wide">{bank.number}</dd>
              </div>
              <div>
                <dt className="text-text-muted">{m.accountName}</dt>
                <dd className="font-medium">{bank.name}</dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-text-muted">
              {fmt(m.nairaRate, {
                rate: Number(fx.rate).toLocaleString(intlLocale(locale), {
                  maximumFractionDigits: 4,
                }),
                date: day(fx.effectiveAt),
              })}
            </p>
          </div>
        )}
        <div className="mt-6">
          <ActionForm action={payRentAction} submit={m.submit}>
            <input type="hidden" name="tenancyId" value={t.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={m.months}
                hint={fmt(m.monthsHint, { date: day(start) })}
                className="sm:col-span-2"
              >
                {({ id, describedBy }) => (
                  <Select id={id} name="months" defaultValue="1" aria-describedby={describedBy}>
                    {options.map((o) => (
                      <option key={o.months} value={o.months}>
                        {o.months === 1 ? m.oneMonth : fmt(m.nMonths, { n: o.months })} ·{" "}
                        {fmt(m.until, { date: day(o.end) })} · {fcfa(o.total)}
                        {fx ? ` (${ngn(o.total)})` : ""}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              {bank && fx && <CurrencyChoice />}
              <Field label={m.paidOn}>
                {({ id }) => (
                  <Input id={id} name="paidOn" type="date" defaultValue={iso(new Date())} />
                )}
              </Field>
              <Field label={m.method}>
                {({ id }) => (
                  <Select id={id} name="method" defaultValue="MOBILE_MONEY">
                    <option value="MOBILE_MONEY">{m.momo}</option>
                    <option value="BANK_TRANSFER">{m.bank}</option>
                    <option value="CASH">{m.cash}</option>
                  </Select>
                )}
              </Field>
              <Field label={m.reference} className="sm:col-span-2">
                {({ id }) => (
                  <Input id={id} name="payerReference" placeholder={m.referencePlaceholder} />
                )}
              </Field>
            </div>
            <Field label={m.proof} hint={m.proofHint}>
              {({ id, describedBy }) => (
                <input
                  id={id}
                  name="evidence"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  aria-describedby={describedBy}
                  className="block w-full text-sm file:mr-3 file:h-11 file:rounded-lg file:border-0 file:bg-surface-2 file:px-4"
                />
              )}
            </Field>
          </ActionForm>
        </div>
      </div>
    </main>
  );
}
