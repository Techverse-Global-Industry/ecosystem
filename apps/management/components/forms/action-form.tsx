"use client";
import { useActionState, type ReactNode } from "react";
import { Button, type ButtonVariant } from "@techverse/ui";
import type { FormState } from "../../server/actions/form.ts";

/** A server-action form with inline error/success messages. */
export function ActionForm({
  action,
  children,
  submit,
  variant = "primary",
  className,
  size = "md",
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  children?: ReactNode | ((s: FormState) => ReactNode);
  submit: string;
  variant?: ButtonVariant;
  className?: string;
  size?: "sm" | "md";
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, null);
  return (
    <form action={formAction} className={className ?? "flex flex-col gap-3"}>
      {state?.error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}
      {state?.fieldErrors && (
        <ul role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {Object.entries(state.fieldErrors).map(([k, v]) => (
            <li key={k}>{v}</li>
          ))}
        </ul>
      )}
      {state?.ok && (
        <p role="status" className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">
          {state.ok}
        </p>
      )}
      {typeof children === "function" ? children(state) : children}
      <div>
        <Button type="submit" variant={variant} size={size} loading={pending}>
          {submit}
        </Button>
      </div>
    </form>
  );
}
