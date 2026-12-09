/** Comments on records and the planning module (spec §24, §27). TG Management admins only. */
import type { CommentTarget, Db, TaskStatus } from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import { ensure, type Actor } from "@techverse/platform-auth";
import { OpsError, TaskInput, canMoveTask, type TaskInput as TaskInputT } from "./model.ts";
import { canComment, canUsePlanning } from "./policies.ts";

const me = (a: Actor) => a as Extract<Actor, { kind: "user" }>;

// ----------------------------------------------------------------- comments

export async function listComments(
  db: Db,
  actor: Actor,
  targetType: CommentTarget,
  targetId: string,
) {
  ensure(canComment(actor));
  return db.comment.findMany({ where: { targetType, targetId }, orderBy: { createdAt: "asc" } });
}

/** Comments stay attached to the record forever (no edit, no delete — the DB role can't delete them either). */
export async function addComment(
  db: Db,
  actor: Actor,
  input: { targetType: CommentTarget; targetId: string; body: string; parentId?: string },
) {
  ensure(canComment(actor));
  const body = input.body.trim();
  if (body.length < 1 || body.length > 4000)
    throw new OpsError("INVALID_INPUT", "Write a comment (up to 4000 characters).");
  if (!/^[0-9a-f-]{36}$/.test(input.targetId))
    throw new OpsError("INVALID_INPUT", "Unknown record.");
  return db.$transaction(async (tx) => {
    const c = await tx.comment.create({
      data: {
        targetType: input.targetType,
        targetId: input.targetId,
        body,
        authorId: me(actor).userId,
        authorLabel: me(actor).label,
        parentId: input.parentId ?? null,
      },
    });
    await writeAudit(tx, {
      app: "MANAGEMENT",
      actor,
      action: "comment.added",
      targetType: input.targetType,
      targetId: input.targetId,
      after: { commentId: c.id },
    });
    return c;
  });
}

// ----------------------------------------------------------------- planning

export async function planningBoard(db: Db, actor: Actor) {
  ensure(canUsePlanning(actor));
  const [tasks, plans, admins] = await Promise.all([
    db.task.findMany({
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
      include: { plan: { select: { title: true } } },
    }),
    db.plan.findMany({ orderBy: { createdAt: "desc" } }),
    db.adminProfile.findMany({
      orderBy: { fullName: "asc" },
      select: { userId: true, fullName: true },
    }),
  ]);
  return { tasks, plans, admins };
}

export async function getTask(db: Db, actor: Actor, id: string) {
  ensure(canUsePlanning(actor));
  return db.task.findUnique({ where: { id }, include: { plan: true, attachments: true } });
}

export async function createTask(db: Db, actor: Actor, raw: TaskInputT) {
  ensure(canUsePlanning(actor));
  const input = TaskInput.parse(raw);
  return db.$transaction(async (tx) => {
    if (
      input.assigneeId &&
      !(await tx.adminProfile.findUnique({ where: { userId: input.assigneeId } }))
    )
      throw new OpsError("INVALID_INPUT", "Assign the task to a TG Management admin.");
    const t = await tx.task.create({
      data: {
        title: input.title,
        description: input.description || null,
        priority: input.priority,
        assigneeId: input.assigneeId ?? null,
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        planId: input.planId ?? null,
        businessEntityId: input.businessEntityId ?? null,
        createdById: me(actor).userId,
        status: "BACKLOG",
      },
    });
    await writeAudit(tx, {
      app: "MANAGEMENT",
      actor,
      action: "task.created",
      targetType: "Task",
      targetId: t.id,
      after: t,
    });
    return t;
  });
}

export async function moveTask(db: Db, actor: Actor, id: string, to: TaskStatus) {
  ensure(canUsePlanning(actor));
  return db.$transaction(async (tx) => {
    const t = await tx.task.findUnique({ where: { id } });
    if (!t) throw new OpsError("NOT_FOUND", "Task not found.");
    if (!canMoveTask(t.status, to))
      throw new OpsError(
        "WRONG_STATE",
        `A ${t.status.toLowerCase().replace("_", " ")} task can’t move to ${to.toLowerCase().replace("_", " ")}.`,
      );
    await tx.task.update({
      where: { id, status: t.status },
      data: { status: to, completedAt: to === "COMPLETED" ? new Date() : null },
    });
    await writeAudit(tx, {
      app: "MANAGEMENT",
      actor,
      action: "task.moved",
      targetType: "Task",
      targetId: id,
      before: { status: t.status },
      after: { status: to },
    });
  });
}

export async function assignTask(db: Db, actor: Actor, id: string, assigneeId: string | null) {
  ensure(canUsePlanning(actor));
  return db.$transaction(async (tx) => {
    const t = await tx.task.findUnique({ where: { id } });
    if (!t) throw new OpsError("NOT_FOUND", "Task not found.");
    if (assigneeId && !(await tx.adminProfile.findUnique({ where: { userId: assigneeId } })))
      throw new OpsError("INVALID_INPUT", "Assign the task to a TG Management admin.");
    await tx.task.update({ where: { id }, data: { assigneeId } });
    await writeAudit(tx, {
      app: "MANAGEMENT",
      actor,
      action: "task.assigned",
      targetType: "Task",
      targetId: id,
      before: { assigneeId: t.assigneeId },
      after: { assigneeId },
    });
  });
}
