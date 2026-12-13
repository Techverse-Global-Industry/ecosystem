"use client";
import { useT } from "../../i18n/client.ts";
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
  const t = useT();
  const m = t.planning;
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
        {m.titleField}
        <Input name="title" required minLength={3} maxLength={200} className="h-10" autoFocus />
      </label>
      <label className={lbl}>
        {m.priorityField}
        <Select name="priority" defaultValue="MEDIUM" className="h-10">
          {["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => (
            <option key={p} value={p}>
              {t.priority[p]}
            </option>
          ))}
        </Select>
      </label>
      <label className={lbl}>
        {m.dueDate}
        <Input type="date" name="dueDate" className="h-10" />
      </label>
      <label className={lbl}>
        {m.responsible}
        <Select name="assigneeId" defaultValue="" className="h-10">
          <option value="">{m.unassigned}</option>
          {admins.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
      </label>
      <label className={lbl}>
        {m.business}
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
        {m.plan}
        <Select name="planId" defaultValue="" className="h-10">
          <option value="">{m.noPlan}</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </label>
      <label className={`${lbl} sm:col-span-2 lg:col-span-4`}>
        {m.description}
        <Textarea name="description" maxLength={4000} className="min-h-16" />
      </label>
      <div className="sm:col-span-2 lg:col-span-4">
        <Button type="submit" size="sm" loading={pending}>
          {m.addTask}
        </Button>
      </div>
    </form>
  );
}
