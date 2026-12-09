import { CalendarDays } from "lucide-react";
import { Badge, humanizeStatus, cn } from "@techverse/ui";
import { fmtDate, tasks } from "./fixtures.ts";

const columns = [
  "BACKLOG",
  "PLANNED",
  "IN_PROGRESS",
  "BLOCKED",
  "REVIEW",
  "COMPLETED",
  "CANCELLED",
] as const;
const priorityTone = { LOW: "neutral", MEDIUM: "info", HIGH: "warning", URGENT: "danger" } as const;

/** Planning module board (spec §27): Backlog → … → Completed / Cancelled. */
export function PlanningBoard() {
  return (
    <div className="flex snap-x gap-3 overflow-x-auto pb-2">
      {columns.map((col) => {
        const items = tasks.filter((t) => t.status === col);
        return (
          <section
            key={col}
            aria-label={humanizeStatus(col)}
            className="w-64 shrink-0 snap-start rounded-xl bg-surface-2/60 p-2"
          >
            <header className="flex items-center justify-between px-2 py-1.5">
              <h3 className="text-xs font-semibold text-text-muted">{humanizeStatus(col)}</h3>
              <span className="tabular text-xs text-text-subtle">{items.length}</span>
            </header>
            <ul className="flex flex-col gap-2">
              {items.map((t) => (
                <li
                  key={t.id}
                  className={cn(
                    "rounded-lg border border-border bg-surface p-3 transition-colors hover:border-border-strong",
                    col === "BLOCKED" && "border-l-2 border-l-danger",
                  )}
                >
                  <p className="text-sm leading-snug">{t.title}</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <Badge tone={priorityTone[t.priority]}>{t.priority.toLowerCase()}</Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-text-subtle">
                      <CalendarDays className="size-3.5" aria-hidden="true" />
                      {fmtDate(t.due)}
                    </span>
                    <span
                      title={t.assignee}
                      className="grid size-6 place-items-center rounded-full bg-accent-soft text-[10px] font-semibold text-accent"
                    >
                      {t.assignee
                        .split(" ")
                        .map((p) => p[0])
                        .join("")}
                    </span>
                  </div>
                </li>
              ))}
              {items.length === 0 && (
                <li className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-text-subtle">
                  Nothing here
                </li>
              )}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
