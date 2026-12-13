import { getT } from "../../../i18n/server.ts";
import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, MessageSquare, Plus, X } from "lucide-react";
import {
  Badge,
  ButtonLink,
  Textarea,
  Timeline,
  cn,
  humanizeStatus,
  fmt,
  STATUS_LABELS,
} from "@techverse/ui";
import { ledgerSetup } from "@techverse/domain-ledger";
import { listComments, planningBoard, TASK_STATUSES } from "@techverse/domain-ops";
import { ActionForm } from "../../../components/forms/action-form.tsx";
import { TaskControls } from "../../../components/planning/task-controls.tsx";
import { TaskForm } from "../../../components/planning/task-form.tsx";
import { PageHeader, Panel } from "../../../components/shell/page-header.tsx";
import { commentAction } from "../../../server/actions/ledger.ts";
import { auditLabel } from "../../../server/audit-labels.ts";
import { db } from "../../../server/db.ts";
import { dateTime, day, initials } from "../../../server/format.ts";
import { requirePageRole } from "../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.planning.title };
}
const priorityTone = { LOW: "neutral", MEDIUM: "info", HIGH: "warning", URGENT: "danger" } as const;
const UUID = /^[0-9a-f-]{36}$/;

/** Spec §27: Backlog → Planned → In Progress → Blocked → Review → Completed / Cancelled. */
export default async function PlanningPage({
  searchParams,
}: {
  searchParams: Promise<{ task?: string; new?: string; mine?: string }>;
}) {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/planning");
  const sp = await searchParams;
  const { t: msg, locale } = await getT();
  const m = msg.planning;
  const statusName = (s: string) => STATUS_LABELS[locale][s] ?? humanizeStatus(s);
  const [{ tasks, plans, admins }, setup] = await Promise.all([
    planningBoard(db, actor),
    ledgerSetup(db, actor),
  ]);
  const name = (id: string | null) => admins.find((a) => a.userId === id)?.fullName ?? null;
  const shown = sp.mine ? tasks.filter((t) => t.assigneeId === actor.userId) : tasks;
  const selected = sp.task && UUID.test(sp.task) ? tasks.find((t) => t.id === sp.task) : undefined;
  const [comments, history] = selected
    ? await Promise.all([
        listComments(db, actor, "TASK", selected.id),
        db.auditLog.findMany({
          where: { targetType: "Task", targetId: selected.id },
          orderBy: { occurredAt: "asc" },
        }),
      ])
    : [[], []];
  const today = new Date(new Date().toISOString().slice(0, 10));
  const adminOpts = admins.map((a) => ({ id: a.userId, name: a.fullName }));

  return (
    <div className="mx-auto max-w-[96rem]">
      <PageHeader
        title={m.title}
        description={fmt(m.open, {
          n: tasks.filter((t) => !["COMPLETED", "CANCELLED"].includes(t.status)).length,
        })}
        actions={
          <>
            <ButtonLink
              href={sp.mine ? "/planning" : "/planning?mine=1"}
              size="sm"
              variant="secondary"
            >
              {sp.mine ? m.allTasks : m.myTasks}
            </ButtonLink>
            <ButtonLink href="/planning?new=1" size="sm" icon={<Plus className="size-4" />}>
              {m.addTask}
            </ButtonLink>
          </>
        }
      />
      {sp.new && (
        <Panel
          title={m.newTask}
          className="mb-4"
          actions={
            <Link
              href="/planning"
              aria-label={msg.common.close}
              className="grid size-9 place-items-center rounded-lg text-text-muted hover:bg-surface-2"
            >
              <X className="size-4" />
            </Link>
          }
        >
          <TaskForm
            admins={adminOpts}
            plans={plans.map((p) => ({ id: p.id, name: p.title }))}
            businesses={setup.businesses.map((b) => ({ id: b.id, name: b.name }))}
          />
        </Panel>
      )}
      <div className="flex gap-4">
        <div className="relative flex min-w-0 flex-1 snap-x gap-3 overflow-x-auto pb-2">
          {TASK_STATUSES.map((col) => {
            const items = shown.filter((t) => t.status === col);
            return (
              <section
                key={col}
                aria-label={statusName(col)}
                className="w-64 shrink-0 snap-start rounded-xl bg-surface-2/60 p-2"
              >
                <header className="flex items-center justify-between px-2 py-1.5">
                  <h2 className="text-xs font-semibold text-text-muted">{statusName(col)}</h2>
                  <span className="tabular text-xs text-text-subtle">{items.length}</span>
                </header>
                <ul className="flex flex-col gap-2">
                  {items.map((t) => {
                    const late =
                      t.dueDate &&
                      t.dueDate < today &&
                      !["COMPLETED", "CANCELLED"].includes(t.status);
                    const who = name(t.assigneeId);
                    return (
                      <li key={t.id} id={`task-${t.id}`}>
                        <Link
                          href={`/planning?task=${t.id}${sp.mine ? "&mine=1" : ""}`}
                          aria-current={selected?.id === t.id ? "true" : undefined}
                          className={cn(
                            "block rounded-lg border border-border bg-surface p-3 transition-colors hover:border-border-strong",
                            col === "BLOCKED" && "border-l-2 border-l-danger",
                            selected?.id === t.id && "border-accent",
                          )}
                        >
                          <p className="text-sm leading-snug">{t.title}</p>
                          {t.plan && (
                            <p className="mt-1 truncate text-2xs text-text-subtle">
                              {t.plan.title}
                            </p>
                          )}
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <Badge tone={priorityTone[t.priority]}>
                              {msg.priority[t.priority]}
                            </Badge>
                            {t.dueDate && (
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 text-xs",
                                  late ? "text-danger" : "text-text-subtle",
                                )}
                              >
                                <CalendarDays className="size-3.5" aria-hidden="true" />
                                {day(t.dueDate, locale)}
                                {late && <span className="sr-only">{m.overdue}</span>}
                              </span>
                            )}
                            <span
                              title={who ?? m.unassigned}
                              className="grid size-6 place-items-center rounded-full bg-accent-soft text-[10px] font-semibold text-accent"
                            >
                              {who ? initials(who) : "–"}
                            </span>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                  {items.length === 0 && (
                    <li className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-text-subtle">
                      {m.nothingHere}
                    </li>
                  )}
                </ul>
              </section>
            );
          })}
        </div>
        {selected && (
          <aside
            aria-label={m.task}
            className="fixed inset-x-0 bottom-0 z-40 max-h-[85dvh] overflow-y-auto rounded-t-2xl border-t border-border bg-bg-elevated p-4 shadow-2xl xl:static xl:max-h-none xl:w-96 xl:shrink-0 xl:rounded-xl xl:border xl:shadow-none"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-base font-semibold">{selected.title}</h2>
              <Link
                href={sp.mine ? "/planning?mine=1" : "/planning"}
                aria-label={m.closeTask}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-text-muted hover:bg-surface-2"
              >
                <X className="size-4" />
              </Link>
            </div>
            <p className="mt-1 text-xs text-text-subtle">
              {selected.plan ? `${selected.plan.title} · ` : ""}
              {fmt(m.priority, { p: (msg.priority[selected.priority] ?? "").toLowerCase() })}
              {selected.dueDate ? ` · ${fmt(m.due, { date: day(selected.dueDate, locale) })}` : ""}
            </p>
            {selected.description && (
              <p className="mt-3 text-sm whitespace-pre-line text-text-muted">
                {selected.description}
              </p>
            )}
            <div className="mt-4">
              <TaskControls
                id={selected.id}
                status={selected.status}
                assigneeId={selected.assigneeId}
                admins={adminOpts}
              />
            </div>
            <h3 className="mt-6 mb-2 flex items-center gap-1.5 text-sm font-semibold">
              <MessageSquare className="size-4" />{" "}
              {fmt(msg.common.commentsCount, { n: comments.length })}
            </h3>
            <ul className="mb-3 space-y-3">
              {comments.map((c) => (
                <li key={c.id}>
                  <p className="text-xs text-text-subtle">
                    <span className="font-medium text-text">{c.authorLabel}</span> ·{" "}
                    {dateTime(c.createdAt, locale)}
                  </p>
                  <p className="mt-0.5 text-sm whitespace-pre-line">{c.body}</p>
                </li>
              ))}
            </ul>
            <ActionForm
              action={commentAction}
              submit={msg.common.addComment}
              size="sm"
              variant="secondary"
            >
              <input type="hidden" name="targetType" value="TASK" />
              <input type="hidden" name="targetId" value={selected.id} />
              <label htmlFor="tc-body" className="sr-only">
                {msg.common.comment}
              </label>
              <Textarea
                id="tc-body"
                name="body"
                required
                maxLength={4000}
                className="min-h-16"
                placeholder={m.commentPlaceholder}
              />
            </ActionForm>
            <h3 className="mt-6 mb-2 text-sm font-semibold">{msg.common.history}</h3>
            <Timeline
              items={history.map((a) => ({
                id: String(a.id),
                title: (
                  <>
                    <span className="font-medium">{a.actorLabel}</span> {auditLabel(a.action, msg)}
                    {a.action === "task.moved" &&
                    a.after &&
                    typeof a.after === "object" &&
                    "status" in a.after
                      ? ` → ${statusName(String(a.after.status))}`
                      : ""}
                  </>
                ),
                meta: dateTime(a.occurredAt, locale),
              }))}
            />
          </aside>
        )}
      </div>
    </div>
  );
}
