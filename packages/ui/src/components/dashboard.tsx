import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "../cn.ts";

/** Tiny trend line. Pure SVG, no chart library. */
export function Sparkline({
  values,
  className,
  label,
  tone = "accent",
}: {
  values: number[];
  className?: string;
  label: string;
  tone?: "accent" | "success" | "danger" | "muted";
}) {
  if (values.length < 2) return null;
  const w = 120;
  const h = 32;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map(
    (v, i) => [(i / (values.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)] as const,
  );
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const color = {
    accent: "var(--tv-accent)",
    success: "var(--tv-success)",
    danger: "var(--tv-danger)",
    muted: "var(--tv-text-subtle)",
  }[tone];
  const gid = `spark-${label.replace(/\W/g, "")}`;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={cn("h-8 w-full", className)}
      role="img"
      aria-label={label}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L${w},${h} L0,${h} Z`} fill={`url(#${gid})`} />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** KPI tile: label, value, change and optional trend. `delta` is a fraction (0.12 = +12%). */
export function StatTile({
  label,
  value,
  delta,
  deltaLabel,
  trend,
  footer,
  goodWhen = "up",
  className,
}: {
  label: string;
  value: ReactNode;
  delta?: number;
  deltaLabel?: string;
  trend?: number[];
  footer?: ReactNode;
  goodWhen?: "up" | "down";
  className?: string;
}) {
  const up = (delta ?? 0) >= 0;
  const good = goodWhen === "up" ? up : !up;
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-border bg-surface p-4",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-text-muted">{label}</p>
        {delta !== undefined && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 text-xs font-medium tabular",
              good ? "text-success" : "text-danger",
            )}
          >
            {up ? (
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            ) : (
              <ArrowDownRight className="size-3.5" aria-hidden="true" />
            )}
            {Math.abs(delta * 100).toFixed(1)}%
            <span className="sr-only"> {deltaLabel ?? "vs previous period"}</span>
          </span>
        )}
      </div>
      <div className="font-display text-2xl font-semibold tracking-tight tabular text-text">
        {value}
      </div>
      {trend && (
        <Sparkline values={trend} label={`${label} trend`} tone={good ? "accent" : "danger"} />
      )}
      {footer && <div className="text-xs text-text-subtle">{footer}</div>}
    </div>
  );
}

/** Ranked horizontal bars (income by property, expenses by category…). */
export function BarList({
  items,
  format = (n) => n.toLocaleString("fr-FR"),
  className,
}: {
  items: { label: string; value: number; hint?: string }[];
  format?: (n: number) => string;
  className?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className={cn("flex flex-col gap-2.5", className)}>
      {items.map((i) => (
        <li key={i.label} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
          <span className="truncate text-sm text-text">{i.label}</span>
          <span className="text-sm tabular text-text-muted">{format(i.value)}</span>
          <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <span
              className="block h-full rounded-full bg-accent"
              style={{ width: `${(i.value / max) * 100}%` }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Vertical activity timeline (audit trail, recent activity). */
export function Timeline({
  items,
  className,
}: {
  items: {
    id: string;
    title: ReactNode;
    meta: ReactNode;
    icon?: ReactNode;
    tone?: "neutral" | "accent" | "success" | "danger";
  }[];
  className?: string;
}) {
  const tones = {
    neutral: "bg-surface-2 text-text-muted",
    accent: "bg-accent-soft text-accent",
    success: "bg-success-soft text-success",
    danger: "bg-danger-soft text-danger",
  };
  return (
    <ol className={cn("relative flex flex-col gap-4", className)}>
      {items.map((it, idx) => (
        <li key={it.id} className="relative flex gap-3">
          {idx < items.length - 1 && (
            <span
              aria-hidden="true"
              className="absolute top-8 bottom-[-1rem] left-[0.9375rem] w-px bg-border"
            />
          )}
          <span
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full",
              tones[it.tone ?? "neutral"],
            )}
          >
            {it.icon}
          </span>
          <div className="min-w-0 pt-1">
            <p className="text-sm text-text">{it.title}</p>
            <p className="mt-0.5 text-xs text-text-subtle">{it.meta}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-surface-2 px-1 font-mono text-[0.6875rem] text-text-muted",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
