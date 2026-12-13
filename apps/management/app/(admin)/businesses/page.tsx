import { getT } from "../../../i18n/server.ts";
import type { Metadata } from "next";
import { Badge, Input, Select, fmt, intlLocale } from "@techverse/ui";
import { currentRate, ledgerSetup } from "@techverse/domain-ledger";
import { convertUp } from "@techverse/platform-payments";
import { ActionForm } from "../../../components/forms/action-form.tsx";
import { PageHeader, Panel } from "../../../components/shell/page-header.tsx";
import { businessAction, categoryAction, rateAction } from "../../../server/actions/setup.ts";
import { dateTime } from "../../../server/format.ts";
import { db } from "../../../server/db.ts";
import { requirePageRole } from "../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.businesses.title };
}

const Active = ({ on, label }: { on: boolean; label: string }) => (
  <label className="flex h-10 items-center gap-2 text-sm">
    <input
      type="checkbox"
      name="isActive"
      defaultChecked={on}
      className="size-4 accent-[var(--tv-accent)]"
    />{" "}
    {label}
  </label>
);

/** Spec §20–§21: the businesses TG Management tracks and its configurable categories. Changes are audited; nothing is deleted. */
export default async function BusinessesPage() {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/businesses");
  const [{ businesses, categories }, fx, { t, locale }] = await Promise.all([
    ledgerSetup(db, actor),
    currentRate(db, actor),
    getT(),
  ]);
  const m = t.businesses;
  const r = t.rate;
  const rate = (v: { toFixed(n: number): string }) =>
    Number(v.toFixed(6)).toLocaleString(intlLocale(locale), { maximumFractionDigits: 6 });
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={m.title} description={m.lead} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={fmt(m.businesses, { n: businesses.length })}>
          <ul className="divide-y divide-border">
            {businesses.map((b) => (
              <li key={b.id} className="py-3">
                <ActionForm
                  action={businessAction}
                  submit={m.save}
                  size="sm"
                  variant="secondary"
                  className="flex flex-wrap items-end gap-2"
                >
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="code" value={b.code} />
                  <Badge tone="neutral" className="mb-2.5 font-mono">
                    {b.code}
                  </Badge>
                  <label className="min-w-40 flex-1">
                    <span className="sr-only">{fmt(m.nameOf, { code: b.code })}</span>
                    <Input name="name" defaultValue={b.name} required className="h-10" />
                  </label>
                  <Active on={b.isActive} label={m.active} />
                </ActionForm>
              </li>
            ))}
          </ul>
          <h3 className="mt-4 mb-2 text-sm font-semibold">{m.addBusiness}</h3>
          <ActionForm
            action={businessAction}
            submit={m.addBusinessButton}
            size="sm"
            className="flex flex-wrap items-end gap-2"
          >
            <label className="flex w-24 flex-col gap-1 text-xs text-text-muted">
              {m.code}
              <Input
                name="code"
                required
                pattern="[A-Za-z]{2,6}"
                maxLength={6}
                className="h-10 uppercase"
              />
            </label>
            <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs text-text-muted">
              {m.name}
              <Input name="name" required className="h-10" />
            </label>
            <input type="hidden" name="isActive" value="on" />
          </ActionForm>
        </Panel>
        <Panel title={fmt(m.categories, { n: categories.length })}>
          <ul className="divide-y divide-border">
            {categories.map((c) => (
              <li key={c.id} className="py-3">
                <ActionForm
                  action={categoryAction}
                  submit={m.save}
                  size="sm"
                  variant="secondary"
                  className="flex flex-wrap items-end gap-2"
                >
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="direction" value={c.direction} />
                  <Badge
                    tone={c.direction === "INCOME" ? "success" : "neutral"}
                    className="mb-2.5 w-16 justify-center"
                  >
                    {c.direction === "INCOME" ? m.incomeShort : m.expenseShort}
                  </Badge>
                  <label className="min-w-40 flex-1">
                    <span className="sr-only">{m.categoryName}</span>
                    <Input name="name" defaultValue={c.name} required className="h-10" />
                  </label>
                  <Active on={c.isActive} label={m.active} />
                </ActionForm>
              </li>
            ))}
          </ul>
          <h3 className="mt-4 mb-2 text-sm font-semibold">{m.addCategory}</h3>
          <ActionForm
            action={categoryAction}
            submit={m.addCategoryButton}
            size="sm"
            className="flex flex-wrap items-end gap-2"
          >
            <label className="flex w-32 flex-col gap-1 text-xs text-text-muted">
              {m.typeLabel}
              <Select name="direction" defaultValue="EXPENSE" className="h-10">
                <option value="INCOME">{t.common.income}</option>
                <option value="EXPENSE">{t.common.expense}</option>
              </Select>
            </label>
            <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs text-text-muted">
              {m.name}
              <Input name="name" required className="h-10" />
            </label>
            <input type="hidden" name="isActive" value="on" />
          </ActionForm>
        </Panel>
        <Panel title={r.title} className="lg:col-span-2">
          <p className="mb-4 max-w-3xl text-sm text-text-muted">{r.lead}</p>
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <p className="text-2xs font-medium tracking-wide text-text-subtle uppercase">
                {r.current}
              </p>
              {fx.latest ? (
                <>
                  <p className="tabular mt-1 text-2xl font-semibold">
                    ₦{rate(fx.latest.rate)} <span className="text-sm font-normal">/ FCFA</span>
                  </p>
                  <p className="text-sm text-text-muted">
                    {fmt(r.example, {
                      naira: `₦${Number(convertUp("10000", fx.latest.rate.toFixed(6))).toLocaleString(intlLocale(locale))}`,
                    })}
                  </p>
                  <p className="mt-1 text-xs text-text-subtle">
                    {fmt(r.setBy, {
                      name: fx.latest.setByLabel,
                      date: dateTime(fx.latest.createdAt, locale),
                    })}
                    {fx.latest.note ? ` · “${fx.latest.note}”` : ""}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm text-warning">{r.none}</p>
              )}
              {fx.history.length > 1 && (
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer text-text-muted hover:text-text">
                    {r.history}
                  </summary>
                  <ul className="mt-2 space-y-1 text-xs text-text-muted">
                    {fx.history.slice(1).map((h) => (
                      <li key={h.id}>
                        ₦{rate(h.rate)} · {h.setByLabel} · {dateTime(h.createdAt, locale)}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
            <ActionForm
              action={rateAction}
              submit={r.submit}
              size="sm"
              className="flex flex-col gap-3"
            >
              <label className="flex flex-col gap-1 text-xs text-text-muted">
                {r.newRate}
                <Input
                  name="rate"
                  required
                  inputMode="decimal"
                  placeholder="2.65"
                  className="h-10"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-text-muted">
                {r.note}
                <Input
                  name="note"
                  maxLength={200}
                  placeholder={r.notePlaceholder}
                  className="h-10"
                />
              </label>
            </ActionForm>
          </div>
        </Panel>
      </div>
    </div>
  );
}
