"use client";
import { useActionState } from "react";
import { ClipboardList, X } from "lucide-react";
import { Button, EmptyState, Field, Input, Select, Textarea } from "@techverse/ui";
import { submitRequestAction } from "../../server/actions/public.ts";
import type { FormState } from "../../server/actions/form.ts";
import { MAX_BASKET, useBasket } from "./basket.tsx";

export function RequestForm({
  defaultName,
  defaultEmail,
}: {
  defaultName?: string;
  defaultEmail?: string;
}) {
  const basket = useBasket();
  const [state, action, pending] = useActionState<FormState, FormData>(submitRequestAction, null);
  const fe = state?.fieldErrors ?? {};
  if (basket.items.length === 0)
    return (
      <EmptyState
        icon={<ClipboardList className="size-5" />}
        title="Your request is empty"
        description={`Add up to ${MAX_BASKET} properties from the listings, then send one request.`}
        action={
          <a href="/listings" className="text-sm text-accent hover:underline">
            Browse listings
          </a>
        }
      />
    );
  return (
    <form
      action={(f) => {
        basket.items.forEach((i) => f.append("propertyId", i.id));
        return action(f);
      }}
      className="flex flex-col gap-5"
    >
      <ul className="flex flex-col gap-2">
        {basket.items.map((i) => (
          <li
            key={i.id}
            className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 px-4 py-2.5"
          >
            <a href={`/listings`} className="truncate text-sm font-medium">
              {i.title}
            </a>
            <button
              type="button"
              aria-label={`Remove ${i.title}`}
              onClick={() => basket.remove(i.id)}
              className="grid size-11 shrink-0 place-items-center rounded-lg text-text-subtle hover:bg-surface"
            >
              <X className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      {state?.error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}
      {fe.propertyIds && (
        <p role="alert" className="text-sm text-danger">
          {fe.propertyIds}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name" required error={fe.contactName}>
          {({ id, invalid }) => (
            <Input
              id={id}
              name="contactName"
              autoComplete="name"
              defaultValue={defaultName}
              aria-invalid={invalid}
            />
          )}
        </Field>
        <Field label="Phone" required error={fe.contactPhone} hint="Benin, Nigeria or other">
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              name="contactPhone"
              type="tel"
              autoComplete="tel"
              aria-describedby={describedBy}
              aria-invalid={invalid}
              placeholder="+229 01 …"
            />
          )}
        </Field>
        <Field label="Email (optional)" error={fe.contactEmail}>
          {({ id }) => (
            <Input
              id={id}
              name="contactEmail"
              type="email"
              autoComplete="email"
              defaultValue={defaultEmail}
            />
          )}
        </Field>
        <Field label="Best way to reach you">
          {({ id }) => (
            <Select id={id} name="preferredContact" defaultValue="WHATSAPP">
              <option value="WHATSAPP">WhatsApp</option>
              <option value="PHONE">Phone call</option>
              <option value="SMS">SMS</option>
              <option value="EMAIL">Email</option>
            </Select>
          )}
        </Field>
        <Field label="Notes" className="sm:col-span-2">
          {({ id }) => (
            <Textarea id={id} name="notes" placeholder="Move-in date, budget, anything else" />
          )}
        </Field>
      </div>
      <Button type="submit" loading={pending}>
        Send one request for {basket.items.length}{" "}
        {basket.items.length === 1 ? "property" : "properties"}
      </Button>
    </form>
  );
}
