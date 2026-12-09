/** Planning statuses and comment targets (spec §24, §27). */
import { z } from "zod";
import type { TaskStatus } from "@techverse/platform-db";

export const TASK_STATUSES = [
  "BACKLOG",
  "PLANNED",
  "IN_PROGRESS",
  "BLOCKED",
  "REVIEW",
  "COMPLETED",
  "CANCELLED",
] as const;

/** Any open status can move to any other open status; Completed/Cancelled can be reopened to Backlog only. */
export function canMoveTask(from: TaskStatus, to: TaskStatus): boolean {
  if (from === to) return false;
  if (from === "COMPLETED" || from === "CANCELLED") return to === "BACKLOG";
  return true;
}

export const TaskInput = z.object({
  title: z.string().trim().min(3, "Give the task a title").max(200),
  description: z.string().trim().max(4000).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  assigneeId: z.string().uuid().optional(),
  dueDate: z.union([z.literal(""), z.iso.date()]).optional(),
  planId: z.string().uuid().optional(),
  businessEntityId: z.string().uuid().optional(),
});
export type TaskInput = z.infer<typeof TaskInput>;

export const COMMENT_TARGETS = [
  "TRANSACTION",
  "TASK",
  "PLAN",
  "PROPERTY",
  "TENANT",
  "BUSINESS_ENTITY",
  "OTHER",
] as const;

export class OpsError extends Error {
  constructor(
    readonly code: "NOT_FOUND" | "WRONG_STATE" | "INVALID_INPUT",
    message: string,
  ) {
    super(message);
    this.name = "OpsError";
  }
}
