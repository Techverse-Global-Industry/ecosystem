import { Check } from "lucide-react";
import { StatusBadge } from "@techverse/ui";

const main = ["Submitted", "Reviewing", "Availability checking"];
const outcomes = [
  { status: "OPTIONS_CONFIRMED", label: "Options confirmed" },
  { status: "PARTIALLY_AVAILABLE", label: "Partially available" },
  { status: "NONE_AVAILABLE", label: "None available" },
];
const tail = ["Customer contacted", "Closed"];

/** The request basket's state machine, as a customer-facing tracker (spec §10). */
export function RequestFlow({ current = 2 }: { current?: number }) {
  return (
    <ol className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.4fr)_repeat(2,minmax(0,1fr))]">
      {main.map((m, i) => (
        <li
          key={m}
          className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 lg:flex-col lg:items-start"
        >
          <span
            className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold ${i < current ? "bg-accent text-accent-contrast" : i === current ? "border-2 border-accent text-accent" : "bg-surface-2 text-text-subtle"}`}
          >
            {i < current ? <Check className="size-4" aria-hidden="true" /> : i + 1}
          </span>
          <span className="text-sm font-medium">{m}</span>
          {i === current && <span className="sr-only">(current step)</span>}
        </li>
      ))}
      <li className="flex flex-col gap-2 rounded-2xl border border-dashed border-border-strong p-3">
        <span className="text-xs font-medium text-text-muted">Outcome, per request</span>
        <div className="flex flex-wrap gap-1.5">
          {outcomes.map((o) => (
            <StatusBadge key={o.status} status={o.status} label={o.label} />
          ))}
        </div>
      </li>
      {tail.map((t, i) => (
        <li
          key={t}
          className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 lg:flex-col lg:items-start"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-text-subtle">
            {main.length + 2 + i}
          </span>
          <span className="text-sm font-medium">{t}</span>
        </li>
      ))}
    </ol>
  );
}
