/** Plain-language audit actions for the activity feed and audit viewer. */
const LABELS: Record<string, string> = {
  "transaction.recorded": "recorded a transaction",
  "transaction.drafted": "saved a draft",
  "transaction.submitted": "sent a draft for verification",
  "transaction.verified": "verified a transaction",
  "transaction.rejected": "rejected a transaction",
  "transaction.cancelled": "cancelled a transaction",
  "transaction.adjustment_requested": "requested a correction",
  "transaction.superseded": "marked a record as adjusted",
  "receipt.issued": "issued a receipt",
  "comment.added": "commented",
  "report.exported": "exported a report",
  "task.created": "created a task",
  "task.moved": "moved a task",
  "task.assigned": "assigned a task",
  "business.created": "added a business",
  "business.updated": "updated a business",
  "category.created": "added a category",
  "category.updated": "updated a category",
};
export const auditLabel = (action: string) => LABELS[action] ?? action.replace(/[._]/g, " ");
export const auditHref = (targetType: string | null, targetId: string | null) =>
  targetId && (targetType === "Transaction" || targetType === "TRANSACTION")
    ? `/ledger/${targetId}`
    : targetId && (targetType === "Task" || targetType === "TASK")
      ? `/planning#task-${targetId}`
      : null;
