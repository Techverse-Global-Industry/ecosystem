import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Field, Input, Select } from "@techverse/ui";
import { getTenantDashboard } from "@techverse/domain-tenancy";
import { db } from "../../../../server/db.ts";
import { fcfa } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";
import { payRentAction } from "../../../../server/actions/tenant.ts";
import { ActionForm } from "../../../../components/action-form.tsx";
import { SiteHeader } from "../../../../components/site/header.tsx";

export const metadata: Metadata = { title: "Submit a rent payment" };
const iso = (d: Date) => d.toISOString().slice(0, 10);

export default async function PayRent() {
  const actor = await requirePageRole(["TENANT"], "/tenant/pay");
  const dash = await getTenantDashboard(db, actor);
  const t = dash?.active;
  if (!t) redirect("/tenant");
  const start = t.nextDueDate ?? new Date();
  const end = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, start.getUTCDate() - 1),
  );
  const instructions = process.env.HOUSING_PAYMENT_INSTRUCTIONS?.trim();
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-xl px-5 py-8 sm:px-8">
        <a href="/tenant" className="text-sm text-text-muted hover:text-text">
          ← My home
        </a>
        <h1 className="mt-3 font-display text-2xl font-bold">Submit a rent payment</h1>
        <p className="mt-1 text-text-muted">
          {t.unit.property.title} · {t.unit.name} · {fcfa(t.rentAmount)} per month
        </p>
        <div className="mt-6 rounded-2xl border border-border bg-surface-2 p-4 text-sm">
          {instructions ? (
            <p className="whitespace-pre-line">{instructions}</p>
          ) : (
            <p className="text-warning">
              TG Housing’s Mobile Money details haven’t been configured yet
              (HOUSING_PAYMENT_INSTRUCTIONS).
            </p>
          )}
        </div>
        <div className="mt-6">
          <ActionForm action={payRentAction} submit="Submit for verification">
            <input type="hidden" name="tenancyId" value={t.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Period from">
                {({ id }) => (
                  <Input id={id} name="periodStart" type="date" defaultValue={iso(start)} />
                )}
              </Field>
              <Field label="Period to">
                {({ id }) => <Input id={id} name="periodEnd" type="date" defaultValue={iso(end)} />}
              </Field>
              <Field label="Amount paid (F)">
                {({ id }) => (
                  <Input
                    id={id}
                    name="amount"
                    inputMode="numeric"
                    defaultValue={t.rentAmount.toFixed(0)}
                  />
                )}
              </Field>
              <Field label="Paid on">
                {({ id }) => (
                  <Input id={id} name="paidOn" type="date" defaultValue={iso(new Date())} />
                )}
              </Field>
              <Field label="Method">
                {({ id }) => (
                  <Select id={id} name="method" defaultValue="MOBILE_MONEY">
                    <option value="MOBILE_MONEY">Mobile Money</option>
                    <option value="BANK_TRANSFER">Bank transfer</option>
                    <option value="CASH">Cash</option>
                  </Select>
                )}
              </Field>
              <Field label="Reference">
                {({ id }) => (
                  <Input id={id} name="payerReference" placeholder="ID from your payment message" />
                )}
              </Field>
            </div>
            <Field
              label="Proof of payment"
              hint="Screenshot or receipt: JPG, PNG, WebP or PDF up to 10 MB."
            >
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
