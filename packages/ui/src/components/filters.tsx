"use client";
import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "../cn.ts";

export interface ChipOption {
  value: string;
  label: string;
  count?: number;
}

/** Toggle chips for quick filters (multi-select by default). Each chip is a 44px target. */
export function FilterChips({
  options,
  value,
  onChange,
  multiple = true,
  label,
  className,
}: {
  options: ChipOption[];
  value: string[];
  onChange: (next: string[]) => void;
  multiple?: boolean;
  label: string;
  className?: string;
}) {
  const toggle = (v: string) => {
    const on = value.includes(v);
    if (multiple) onChange(on ? value.filter((x) => x !== v) : [...value, v]);
    else onChange(on ? [] : [v]);
  };
  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap gap-2", className)}>
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(o.value)}
            className={cn(
              "inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors duration-[var(--duration-fast)]",
              on
                ? "border-accent bg-accent text-accent-contrast"
                : "border-border bg-surface text-text hover:border-border-strong",
            )}
          >
            {on && <Check className="size-3.5" aria-hidden="true" />}
            {o.label}
            {o.count !== undefined && (
              <span className={cn("tabular text-xs", on ? "opacity-80" : "text-text-subtle")}>
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Responsive filter row: stacks on phones, aligns in a row on larger screens. */
export function FilterBar({
  children,
  actions,
  className,
}: {
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3 sm:flex-row sm:flex-wrap sm:items-end",
        className,
      )}
    >
      <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}
