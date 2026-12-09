"use client";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { cn } from "../cn.ts";

export interface TabItem {
  value: string;
  label: ReactNode;
  count?: number;
}

/** Accessible tabs (arrow keys move between tabs) with a sliding indicator. */
export function Tabs({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: TabItem[];
  value: string;
  onChange: (v: string) => void;
  label: string;
  className?: string;
}) {
  const group = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + items.length) % items.length;
    refs.current[next]?.focus();
    onChange(items[next]!.value);
  };
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("flex gap-1 overflow-x-auto border-b border-border", className)}
    >
      {items.map((t, i) => {
        const on = t.value === value;
        return (
          <button
            key={t.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="tab"
            type="button"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            onKeyDown={(e) => onKey(e, i)}
            onClick={() => onChange(t.value)}
            className={cn(
              "relative inline-flex h-11 shrink-0 items-center gap-2 px-3 text-sm font-medium transition-colors",
              on ? "text-text" : "text-text-muted hover:text-text",
            )}
          >
            {t.label}
            {t.count !== undefined && (
              <span className="tabular rounded-full bg-surface-2 px-1.5 text-xs text-text-muted">
                {t.count}
              </span>
            )}
            {on && (
              <motion.span
                layoutId={`tab-${group}`}
                className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
