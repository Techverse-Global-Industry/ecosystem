"use client";
import { useT } from "../../i18n/client.ts";
import { useActionState } from "react";
import { Button, Input } from "@techverse/ui";
import type { TaxonomyState } from "../../server/actions/admin.ts";

/** One row: rename an existing department/category, or add a new one. */
export function TaxonomyForm({
  action,
  id,
  name,
  faculty,
  withFaculty,
  submit,
}: {
  action: (s: TaxonomyState, f: FormData) => Promise<TaxonomyState>;
  id?: string;
  name?: string;
  faculty?: string | null;
  withFaculty?: boolean;
  submit: string;
}) {
  const a = useT().admin;
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-2">
        {id && <input type="hidden" name="id" value={id} />}
        <label className="flex min-w-44 flex-1 flex-col gap-1 text-xs text-text-muted">
          {a.name}
          <Input name="name" defaultValue={name} required minLength={2} maxLength={80} />
        </label>
        {withFaculty && (
          <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs text-text-muted">
            {a.faculty}
            <Input name="faculty" defaultValue={faculty ?? ""} maxLength={120} />
          </label>
        )}
        <Button type="submit" size="sm" variant={id ? "secondary" : "primary"} loading={pending}>
          {submit}
        </Button>
      </div>
      {state?.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="text-sm text-success">
          {state.ok}
        </p>
      )}
    </form>
  );
}
