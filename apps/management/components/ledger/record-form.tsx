"use client";
import { useActionState, useState } from "react";
import { Button, Field, Input, Select, Textarea } from "@techverse/ui";
import { recordAction } from "../../server/actions/ledger.ts";
import type { FormState } from "../../server/actions/form.ts";

type Opt = { id: string; name: string };
const a = (p: { id: string; describedBy: string | undefined; invalid: boolean }) => ({
  id: p.id,
  "aria-describedby": p.describedBy,
  "aria-invalid": p.invalid || undefined,
});

/** Spec §21: record income or an expense. Direction follows the category; evidence is optional supporting material. */
export function RecordForm({
  businesses,
  categories,
  properties,
  today,
}: {
  businesses: Opt[];
  categories: (Opt & { direction: "INCOME" | "EXPENSE" })[];
  properties: Opt[];
  today: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(recordAction, null);
  const [direction, setDirection] = useState<"INCOME" | "EXPENSE">("INCOME");
  const fe = state?.fieldErrors ?? {};
  const cats = categories.filter((c) => c.direction === direction);
  return (
    <form
      action={action}
      className="grid gap-5 rounded-xl border border-border bg-surface p-4 sm:p-6 md:grid-cols-2"
    >
      {state?.error && (
        <p
          role="alert"
          className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger md:col-span-2"
        >
          {state.error}
        </p>
      )}
      <fieldset className="md:col-span-2">
        <legend className="mb-2 text-sm font-medium">Type</legend>
        <div className="inline-flex rounded-lg border border-border p-1">
          {(["INCOME", "EXPENSE"] as const).map((d) => (
            <label
              key={d}
              className={`flex h-10 cursor-pointer items-center rounded-md px-4 text-sm has-focus-visible:outline-2 has-focus-visible:outline-accent ${direction === d ? "bg-accent text-accent-contrast" : "text-text-muted"}`}
            >
              <input
                type="radio"
                name="direction"
                value={d}
                checked={direction === d}
                onChange={() => setDirection(d)}
                className="sr-only"
              />
              {d === "INCOME" ? "Income" : "Expense"}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Business" required error={fe.businessEntityId}>
        {(p) => (
          <Select {...a(p)} name="businessEntityId" required defaultValue="">
            <option value="" disabled>
              Choose…
            </option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Category" required error={fe.categoryId}>
        {(p) => (
          <Select {...a(p)} name="categoryId" required defaultValue="" key={direction}>
            <option value="" disabled>
              Choose…
            </option>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Amount (FCFA)" required error={fe.amount}>
        {(p) => (
          <Input
            {...a(p)}
            name="amount"
            inputMode="decimal"
            required
            placeholder="25 000"
            autoComplete="off"
          />
        )}
      </Field>
      <Field label="Date" required error={fe.occurredOn}>
        {(p) => (
          <Input
            {...a(p)}
            type="date"
            name="occurredOn"
            required
            defaultValue={today}
            max={today}
          />
        )}
      </Field>
      <Field
        label={direction === "INCOME" ? "Received from" : "Paid to"}
        hint="Customer, supplier or person"
        error={fe.party}
      >
        {(p) => <Input {...a(p)} name="party" maxLength={120} />}
      </Field>
      <Field label="Property" hint="Optional — for property income or costs">
        {(p) => (
          <Select {...a(p)} name="propertyRefId" defaultValue="">
            <option value="">None</option>
            {properties.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field
        label="Payment method"
        hint="e.g. MTN MoMo, Moov Money, cash, bank transfer"
        error={fe.paymentMethod}
      >
        {(p) => <Input {...a(p)} name="paymentMethod" maxLength={40} list="methods" />}
      </Field>
      <datalist id="methods">
        {["MTN MoMo", "Moov Money", "Celtiis Cash", "Cash", "Bank transfer"].map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>
      <Field
        label="Payment reference"
        hint="Transaction ID from the statement"
        error={fe.paymentReference}
      >
        {(p) => <Input {...a(p)} name="paymentReference" maxLength={80} />}
      </Field>
      <Field label="Notes" className="md:col-span-2" error={fe.notes}>
        {(p) => <Textarea {...a(p)} name="notes" maxLength={1000} className="min-h-20" />}
      </Field>
      <Field
        label="Evidence"
        hint="Screenshots, slips or invoices (JPG, PNG, WebP or PDF, 10 MB each, up to 5). Evidence supports a record; it is not proof on its own."
        className="md:col-span-2"
        error={fe.evidence}
      >
        {(p) => (
          <input
            {...a(p)}
            type="file"
            name="evidence"
            multiple
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="block w-full text-sm text-text-muted file:mr-3 file:h-10 file:rounded-lg file:border-0 file:bg-surface-2 file:px-3 file:text-sm file:text-text"
          />
        )}
      </Field>
      <div className="flex flex-wrap gap-2 md:col-span-2">
        <Button type="submit" name="intent" value="submit" loading={pending}>
          Record & send for verification
        </Button>
        <Button type="submit" name="intent" value="draft" variant="secondary" disabled={pending}>
          Save as draft
        </Button>
      </div>
    </form>
  );
}
