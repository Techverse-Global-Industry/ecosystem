"use client";
import { useState } from "react";
import { Field, Input, Select } from "@techverse/ui";
import { useT } from "../../i18n/client.ts";

/** FCFA by Mobile Money, or naira to the Nigerian account; asks for the naira sent (D-071). */
export function CurrencyChoice() {
  const m = useT().pay;
  const [currency, setCurrency] = useState<"XOF" | "NGN">("XOF");
  return (
    <>
      <Field label={m.whichAccount} className="sm:col-span-2">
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
      {currency === "NGN" && (
        <Field label={m.amountNaira} hint={m.amountNairaHint} className="sm:col-span-2">
          {({ id, describedBy }) => (
            <Input
              id={id}
              name="paidAmount"
              inputMode="numeric"
              required
              aria-describedby={describedBy}
            />
          )}
        </Field>
      )}
    </>
  );
}
