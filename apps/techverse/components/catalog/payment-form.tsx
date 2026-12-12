"use client";
import { useActionState, useState } from "react";
import { Paperclip, ShieldCheck } from "lucide-react";
import { Button, Field, Input, Select } from "@techverse/ui";
import { submitPaymentAction, type FormState } from "../../server/actions/catalog.ts";
import { useT } from "../../i18n/client.ts";

export function PaymentForm({
  orderId,
  orderReference,
  amount,
}: {
  orderId: string;
  orderReference: string;
  amount: string;
}) {
  const m = useT().pay;
  const [state, action, pending] = useActionState<FormState, FormData>(submitPaymentAction, null);
  const [files, setFiles] = useState<string[]>([]);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="orderReference" value={orderReference} />
      {state?.error && (
        <p
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5 text-sm text-danger"
        >
          {state.error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={m.howPaid}>
          {({ id }) => (
            <Select id={id} name="method" defaultValue="MOBILE_MONEY">
              <option value="MOBILE_MONEY">{m.momo}</option>
              <option value="BANK_TRANSFER">{m.bank}</option>
            </Select>
          )}
        </Field>
        <Field label={m.amount} hint={m.amountHint} error={fe.amount}>
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              name="amount"
              inputMode="numeric"
              defaultValue={amount}
              aria-describedby={describedBy}
              aria-invalid={invalid}
              required
            />
          )}
        </Field>
      </div>
      <Field label={m.reference} hint={m.referenceHint} error={fe.payerReference}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            name="payerReference"
            autoComplete="off"
            aria-describedby={describedBy}
            aria-invalid={invalid}
            placeholder={m.referencePlaceholder}
            required
          />
        )}
      </Field>
      <Field label={m.proof} hint={m.proofHint} error={fe.evidence}>
        {({ id, describedBy, invalid }) => (
          <label
            htmlFor={id}
            className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-surface px-4 py-5 text-center text-sm text-text-muted hover:border-accent"
          >
            <Paperclip className="size-5" aria-hidden="true" />
            {files.length ? (
              <span className="text-text">{files.join(", ")}</span>
            ) : (
              <span>{m.chooseFile}</span>
            )}
            <input
              id={id}
              name="evidence"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,application/pdf"
              aria-describedby={describedBy}
              aria-invalid={invalid}
              className="sr-only"
              onChange={(e) => setFiles([...(e.target.files ?? [])].map((f) => f.name))}
            />
          </label>
        )}
      </Field>
      <p className="flex gap-2 text-xs text-text-muted">
        <ShieldCheck className="mt-px size-4 shrink-0" aria-hidden="true" />
        {m.checkedNote}
      </p>
      <Button type="submit" loading={pending}>
        {m.submit}
      </Button>
    </form>
  );
}
