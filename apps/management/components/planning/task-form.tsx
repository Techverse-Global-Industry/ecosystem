"use client";
import { useActionState } from "react";
import { Button, Input, Select, Textarea } from "@techverse/ui";
import { createTaskAction } from "../../server/actions/planning.ts";
import type { FormState } from "../../server/actions/form.ts";

type Opt = { id: string; name: string };

export function TaskForm({
  admins,
  plans,
  businesses,
}: {
  admins: Opt[];
  plans: Opt[];
  businesses: Opt[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(createTaskAction, null);
  const lbl = "flex flex-col gap-1 text-xs font-medium text-text-muted";
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {(state?.error || state?.fieldErrors) && (
        <p
          role="alert"
          className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger sm:col-span-2 lg:col-span-4"
        >
          {state.error ?? Object.values(state.fieldErrors ?? {}).join(" ")}
        </p>
      )}
      <label className={`${lbl} sm:col-span-2`}>
        Title
        <Input name="title" required minLength={3} maxLength={200} className="h-10" autoFocus />
      </label>
      <label className={lbl}>
        Priority
        <Select name="priority" defaultValue="MEDIUM" className="h-10">
          {["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => (
            <option key={p} value={p}>
              {p.charAt(0) + p.slice(1).toLowerCase()}
            </option>
          ))}
        </Select>
      </label>
      <label className={lbl}>
        Due date
        <Input type="date" name="dueDate" className="h-10" />
      </label>
      <label className={lbl}>
        Responsible
        <Select name="assigneeId" defaultValue="" className="h-10">
          <option value="">Unassigned</option>
          {admins.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
      </label>
      <label className={lbl}>
        Business
        <Select name="businessEntityId" defaultValue="" className="h-10">
          <option value="">—</option>
          {businesses.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
      </label>
      <label className={lbl}>
        Plan
        <Select name="planId" defaultValue="" className="h-10">
          <option value="">No plan</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </label>
      <label className={`${lbl} sm:col-span-2 lg:col-span-4`}>
        Description
        <Textarea name="description" maxLength={4000} className="min-h-16" />
      </label>
      <div className="sm:col-span-2 lg:col-span-4">
        <Button type="submit" size="sm" loading={pending}>
          Add task
        </Button>
      </div>
    </form>
  );
}
