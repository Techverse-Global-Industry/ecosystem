import type { Messages } from "../i18n/messages.ts";

/** Plain-language audit actions for the activity feed and audit viewer, in the admin's language. */
export const auditLabel = (action: string, t: Messages) =>
  t.audit[action] ?? action.replace(/[._]/g, " ");
export const auditHref = (targetType: string | null, targetId: string | null) =>
  targetId && (targetType === "Transaction" || targetType === "TRANSACTION")
    ? `/ledger/${targetId}`
    : targetId && (targetType === "Task" || targetType === "TASK")
      ? `/planning#task-${targetId}`
      : null;
