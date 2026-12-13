"use client";
import { useT } from "../../i18n/client.ts";
import { useActionState, useRef } from "react";
import { STATUS_LABELS, Select, useLocale } from "@techverse/ui";
import { assignTaskAction, moveTaskAction } from "../../server/actions/planning.ts";
import type { FormState } from "../../server/actions/form.ts";

const OPEN = ["BACKLOG", "PLANNED", "IN_PROGRESS", "BLOCKED", "REVIEW", "COMPLETED", "CANCELLED"];

/** Status and assignee pickers that save on change (with a button for no-JS). */
export function TaskControls({
  id,
  status,
  assigneeId,
  admins,
}: {
  id: string;
  status: string;
  assigneeId: string | null;
  admins: { id: string; name: string }[];
}) {
  const m = useT().planning;
  const LABEL = STATUS_LABELS[useLocale()];
  const [moveState, move, moving] = useActionState<FormState, FormData>(moveTaskAction, null);
  const [assignState, assign, assigning] = useActionState<FormState, FormData>(
    assignTaskAction,
    null,
  );
  const mf = useRef<HTMLFormElement>(null);
  const af = useRef<HTMLFormElement>(null);
  const closed = status === "COMPLETED" || status === "CANCELLED";
  const options = closed ? [status, "BACKLOG"] : OPEN;
  return (
    <div className="space-y-3">
      <form ref={mf} action={move} className="flex flex-col gap-1">
        <input type="hidden" name="id" value={id} />
        <label htmlFor={`st-${id}`} className="text-xs font-medium text-text-muted">
          {m.status}
          {closed && m.reopen}
        </label>
        <Select
          id={`st-${id}`}
          name="status"
          key={status}
          defaultValue={status}
          disabled={moving}
          onChange={() => mf.current?.requestSubmit()}
          className="h-10"
        >
          {options.map((s) => (
            <option key={s} value={s} disabled={s === status}>
              {LABEL[s]}
            </option>
          ))}
        </Select>
        {moveState?.error && (
          <p role="alert" className="text-xs text-danger">
            {moveState.error}
          </p>
        )}
        <noscript>
          <button type="submit">{m.move}</button>
        </noscript>
      </form>
      <form ref={af} action={assign} className="flex flex-col gap-1">
        <input type="hidden" name="id" value={id} />
        <label htmlFor={`as-${id}`} className="text-xs font-medium text-text-muted">
          {m.responsible}
        </label>
        <Select
          id={`as-${id}`}
          name="assigneeId"
          key={assigneeId ?? ""}
          defaultValue={assigneeId ?? ""}
          disabled={assigning}
          onChange={() => af.current?.requestSubmit()}
          className="h-10"
        >
          <option value="">{m.unassigned}</option>
          {admins.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
        {assignState?.error && (
          <p role="alert" className="text-xs text-danger">
            {assignState.error}
          </p>
        )}
        <noscript>
          <button type="submit">{m.assign}</button>
        </noscript>
      </form>
    </div>
  );
}
