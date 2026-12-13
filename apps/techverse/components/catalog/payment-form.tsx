"use client";
import { useActionState, useState } from "react";
import { Paperclip, ShieldCheck } from "lucide-react";
import { Button, Field, Input, Select, fmt } from "@techverse/ui";
import { submitPaymentAction, type FormState } from "../../server/actions/catalog.ts";
import { useT } from "../../i18n/client.ts";

export function PaymentForm({
  orderId,
  orderReference,
  amount,
  naira,
}: {
  orderId: string;
  orderReference: string;
  amount: string;
  /** Naira to send at today's rate, when naira payments are open (D-071). */
  naira?: string | null;
}) {
  const m = useT().pay;
  const [state, action, pending] = useActionState<FormState, FormData>(submitPaymentAction, null);
  const [files, setFiles] = useState<string[]>([]);
  const [currency, setCurrency] = useState<"XOF" | "NGN">("XOF");
  const inNaira = currency === "NGN" && Boolean(naira);
  const ngn = (n: string) => `₦${Number(n).toLocaleString("fr-FR")}`;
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
      {naira && (
        <Field label={m.whichAccount}>
          {({ id }) => (
            <Select
              id={id}
              name="currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value === "NGN" ? "NGN" : "XOF")}
            >
              <option value="XOF">{m.paidFcfa}</option>
              <option value="NGN">{m.paidNaira}</option>
            </Select>
          )}
        </Field>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {inNaira ? (
          <input type="hidden" name="method" value="BANK_TRANSFER" />
        ) : (
          <Field label={m.howPaid}>
            {({ id }) => (
              <Select id={id} name="method" defaultValue="MOBILE_MONEY">
                <option value="MOBILE_MONEY">{m.momo}</option>
                <option value="BANK_TRANSFER">{m.bank}</option>
              </Select>
            )}
          </Field>
        )}
        <Field
          key={currency}
          label={inNaira ? m.amountNaira : m.amount}
          hint={inNaira ? fmt(m.amountNairaHint, { naira: ngn(naira!) }) : m.amountHint}
          error={fe.amount}
        >
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              name="amount"
              inputMode="numeric"
              defaultValue={inNaira ? naira! : amount}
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
